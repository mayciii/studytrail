import { createClient, type User } from "@supabase/supabase-js";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { decode, type Profile } from "./profile";
import { key } from "./storage";
const config = (
  window as Window & {
    studytrailConfig?: { url: string; publishableKey: string };
  }
).studytrailConfig;
const url = import.meta.env.VITE_SUPABASE_URL || config?.url,
  token =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || config?.publishableKey;
const db = url && token ? createClient(url, token) : null;
export type Workspace = { profile: Profile; update: (p: Profile) => void };
type Props = { children: (w: Workspace) => ReactNode };
export function Account({ children }: Props) {
  const [user, setUser] = useState<User | null | undefined>(
      db ? undefined : null,
    ),
    [guest, enter] = useState(false),
    [signup, toggle] = useState(false),
    [error, msg] = useState(""),
    [busy, wait] = useState(false);
  const [dark, theme] = useState(() => localStorage.studyTheme === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.studyTheme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const sub = db?.auth.onAuthStateChange((_, s) => {
      setUser(s?.user ?? null);
      if (s) enter(false);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  return (
    <>
      <div className="bar">
        <b>Studytrail</b>
        <span>{user?.email || (guest ? "Local workspace" : "")}</span>
        <button onClick={() => theme(!dark)}>
          {dark ? "Light" : "Dark"} mode
        </button>
        {guest && <button onClick={() => enter(false)}>Account</button>}
        {user && (
          <button
            onClick={async () => {
              const result = await db!.auth.signOut({ scope: "local" });
              if (result.error) alert(result.error.message);
            }}
          >
            Sign out
          </button>
        )}
      </div>
      {user === undefined ? (
        <main>Checking session…</main>
      ) : user || guest ? (
        <Sync key={user?.id || "guest"} id={user?.id}>
          {children}
        </Sync>
      ) : (
        <main className="login">
          <section>
            <div className="ey">Studytrail / Learning workspace</div>
            <h1>{signup ? "Create your account" : "Welcome back"}</h1>
            <p>
              Keep your roadmap, study notes and certificates together across
              devices.
            </p>
          </section>
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!db) return;
              const f = new FormData(e.currentTarget),
                credentials = {
                  email: String(f.get("email")).trim(),
                  password: String(f.get("password")),
                };
              wait(true);
              msg("");
              try {
                const result = signup
                  ? await db.auth.signUp({
                      ...credentials,
                      options: {
                        emailRedirectTo: location.origin + location.pathname,
                      },
                    })
                  : await db.auth.signInWithPassword(credentials);
                if (result.error) msg(result.error.message);
                else if (!result.data.session) {
                  toggle(false);
                  msg(
                    "Check your email to confirm your account, then sign in.",
                  );
                }
              } catch {
                msg("Connection failed. Please try again.");
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              Email
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={signup ? 8 : 1}
                autoComplete={signup ? "new-password" : "current-password"}
              />
            </label>
            {!db && (
              <p>
                Cloud access needs Supabase configuration. You can use the local
                workspace now.
              </p>
            )}
            <p role="status">{error}</p>
            <button disabled={!db || busy} className="green">
              {busy ? "Please wait…" : signup ? "Sign up" : "Log in"}
            </button>
            <button
              type="button"
              className="plain"
              onClick={() => {
                toggle(!signup);
                msg("");
              }}
            >
              {signup ? "Already registered? Log in" : "Create an account"}
            </button>
          </form>
          <button onClick={() => enter(true)}>
            Continue on this device only
          </button>
        </main>
      )}
    </>
  );
}
function Sync({ children, id }: Props & { id?: string }) {
  const [profile, set] = useState<Profile>(),
    [status, show] = useState("Loading…");
  const pending = useRef<Profile | null>(null),
    rev = useRef(0),
    busy = useRef(false),
    blocked = useRef(false);
  const local = "studytrail-guest-v2";
  async function sync() {
    if (!id || !db || busy.current || blocked.current) return;
    busy.current = true;
    try {
      const table = db.from("studytrail_profiles");
      if (!pending.current) {
        const r = await table
          .select("revision,payload")
          .eq("user_id", id)
          .maybeSingle();
        if (r.error) throw r.error;
        if (pending.current) {
          queueMicrotask(sync);
          return;
        }
        if (!profile || rev.current !== (r.data?.revision || 0)) {
          const v = decode(r.data?.payload ?? [{}, [], {}]);
          rev.current = r.data?.revision || 0;
          set(v);
        }
      }
      while (pending.current) {
        const payload = pending.current,
          revision = rev.current + 1;
        const r = await (
          rev.current
            ? table
                .update({ payload, revision })
                .eq("user_id", id)
                .eq("revision", rev.current)
            : table.insert({ user_id: id, payload, revision })
        )
          .select("revision")
          .maybeSingle();
        if (r.error?.code === "23505" || (!r.error && !r.data)) {
          blocked.current = true;
          show(
            "Another device saved changes. Export your work before loading the cloud copy.",
          );
          return;
        }
        if (r.error) throw r.error;
        rev.current = revision;
        if (payload === pending.current) pending.current = null;
      }
      show("Synced with Supabase");
    } catch {
      show(
        "Sync unavailable. Check your connection and database setup. Changes may be unsaved.",
      );
    } finally {
      busy.current = false;
      if (pending.current && !blocked.current)
        show("Unsynced changes · Retrying automatically");
    }
  }
  useEffect(() => {
    if (!id) {
      try {
        set(
          decode(
            JSON.parse(
              localStorage[local] || localStorage[key] || "[{},[],{}]",
            ),
          ),
        );
        show("Local workspace · This browser only");
      } catch {
        show("Unable to read local backup.");
      }
      return;
    }
    sync();
    const timer = setInterval(sync, 10000);
    window.addEventListener("focus", sync);
    const guard = (e: BeforeUnloadEvent) => {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", guard);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", sync);
      window.removeEventListener("beforeunload", guard);
    };
  }, [id, !!profile]);
  function update(v: Profile) {
    set(v);
    if (id) {
      pending.current = v;
      show("Saving…");
      sync();
    } else
      try {
        localStorage[local] = JSON.stringify(v);
      } catch {
        show("Storage unavailable. Export a backup.");
      }
  }
  return (
    <>
      <div className="sync" role="status">
        {status}{" "}
        {blocked.current && (
          <button
            onClick={() => {
              if (confirm("Discard unsynced edits and load cloud data?")) {
                blocked.current = false;
                pending.current = null;
                rev.current = -1;
                sync();
              }
            }}
          >
            Load cloud copy
          </button>
        )}
      </div>
      {profile && children({ profile, update })}
    </>
  );
}
