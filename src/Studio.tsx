import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  Target,
  Route,
  CalendarDays,
  ChartColumn,
  Award,
  Notebook,
  Link,
  Bookmark,
  Settings2,
  PanelLeft,
  Search,
  Sun,
  Bell,
  X,
  Mountain,
} from "lucide-react";
import { useWorkspace, type W } from "./useWorkspace";
import { fresh, recordOf, stamp, type Entry, type Goal } from "./model";
import { Wizard } from "./forms";
import { Card, Goals, Feed, Overview } from "./goals";
import { Lesson, Roadmap } from "./roadmap";
import { Records, Focus, Editor } from "./records";
import { Settings, Inbox } from "./settings";
import { Analytics } from "./analytics";
import "./studio.css";
const pages = [
  "Dashboard",
  "My Goals",
  "Learning Roadmap",
  "Study Planner",
  "Analytics",
  "Certificates",
  "Notes",
  "Resources",
  "Saved for Later",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Target,
  Route,
  CalendarDays,
  ChartColumn,
  Award,
  Notebook,
  Link,
  Bookmark,
  Settings2,
];
function Modal({ w }: { w: W }) {
  const ref = useRef<HTMLDialogElement>(null),
    [q, set] = useState(""),
    { modal, d, draft, show } = w;
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  function submit(g: Goal, mode: string) {
    const editing = d.goals.some((o) => o.id === g.id),
      primary = !editing && mode === "Primary";
    if (
      editing &&
      draft?.items.some((o) => !g.items.some((x) => x.id === o.id)) &&
      !confirm("Remove existing activities and their progress from this goal?")
    )
      return;
    if (!editing && mode === "Save for Later") {
      w.add({
        ...recordOf("Saved for Later", g.title),
        draft: g,
        url: g.url,
        provider: g.provider,
        category: g.category,
        minutes: g.hours * 60,
        priority: g.priority,
        text: g.motivation,
      });
      return;
    }
    if (
      editing &&
      g.auto &&
      !confirm("Regenerate incomplete future plans when saving these changes?")
    )
      return;
    const v = {
      ...g,
      status: editing
        ? g.status
        : mode === "Planned"
          ? ("Planned" as const)
          : ("Active" as const),
    };
    if (
      w.save(
        {
          goals: w.goals(v),
          primary: primary ? v.id : d.primary,
          entries: (v.auto ? w.regenerate(v) : d.entries).filter(
            (e) => e.id !== w.source,
          ),
        },
        "Goal saved",
        editing ? undefined : "Added " + v.title,
        v.id,
      )
    )
      w.go("My Goals/" + v.id);
  }
  const match = (x: string) => x.toLowerCase().includes(q.toLowerCase());
  return (
    <dialog
      ref={ref}
      onCancel={() => show("")}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          ref.current?.querySelector("form")?.requestSubmit();
        }
      }}
    >
      <button className="close" aria-label="Close" onClick={() => show("")}>
        <X />
      </button>
      {modal === "wizard" && (
        <Wizard
          initial={draft!}
          d={d}
          save={submit}
          close={() => show("")}
          editing={d.goals.some((o) => o.id === draft?.id)}
        />
      )}
      {modal === "entry" && <Editor w={w} />}
      {["lesson", "edit"].includes(modal) && <Lesson key={w.item?.id} w={w} />}
      {modal === "inbox" && <Inbox w={w} />}
      {modal === "search" && (
        <>
          <input
            autoFocus
            placeholder="Search workspace"
            onChange={(e) => set(e.target.value)}
          />
          {d.goals.map((g) => (
            <div key={g.id}>
              {match(g.title) && (
                <button onClick={() => w.go("My Goals/" + g.id)}>
                  {g.title}
                </button>
              )}
              {q &&
                g.items
                  .filter((x) => match(x.title))
                  .map((x) => (
                    <button key={x.id} onClick={() => w.open(g, x)}>
                      {x.title}
                    </button>
                  ))}
            </div>
          ))}
          {q &&
            d.entries
              .filter(
                (o) =>
                  !["Activity", "Session"].includes(o.kind) &&
                  match(o.title + o.text),
              )
              .map((o) => (
                <button key={o.id} onClick={() => w.add(o)}>
                  {o.title}
                </button>
              ))}
        </>
      )}
      {modal === "quick" && (
        <>
          <h2>Quick add</h2>
          <button onClick={() => w.wizard(fresh(d.settings))}>New goal</button>
          {pages
            .slice(3, 9)
            .filter((k) => k !== "Analytics")
            .map((k) => (
              <button
                key={k}
                onClick={() =>
                  w.add({
                    ...recordOf(
                      k as Entry["kind"],
                      "",
                      k === "Saved for Later" ? "" : w.g?.id || d.primary,
                    ),
                    date: k === "Study Planner" ? w.day : "",
                  })
                }
              >
                {k}
              </button>
            ))}
        </>
      )}
    </dialog>
  );
}
function Content({ w }: { w: W }) {
  const { g, d, page, tab, day, go } = w,
    p = d.settings,
    primary = d.goals.find((o) => o.id === d.primary);
  const hour = Number(
    new Date(w.now).toLocaleString("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: p.zone,
    }),
  );
  if (g)
    return (
      <>
        <Card w={w} g={g} detail />
        <div className="flex">
          {[
            "Overview",
            "Roadmap",
            "Study Schedule",
            "Notes",
            "Resources",
            "Analytics",
          ].map((k) => (
            <button
              key={k}
              aria-pressed={tab === k}
              onClick={() => go("My Goals/" + g.id + "/" + k)}
            >
              {k}
            </button>
          ))}
        </div>
        {tab === "Overview" ? (
          <Overview w={w} g={g} />
        ) : tab === "Roadmap" ? (
          <Roadmap w={w} g={g} />
        ) : tab === "Analytics" ? (
          <Analytics w={w} goal={g.id} />
        ) : (
          <Records
            w={w}
            goal={g.id}
            kind={
              (tab === "Study Schedule"
                ? "Study Planner"
                : tab) as Entry["kind"]
            }
          />
        )}
      </>
    );
  switch (page) {
    case "My Goals":
      return <Goals w={w} />;
    case "Learning Roadmap":
      return (
        <section>
          <h2>Data Science & AI · long-term plan</h2>
          {d.goals.map((o) => (
            <article key={o.id}>
              <small>{o.phase || o.category}</small>
              <br />
              <button onClick={() => go("My Goals/" + o.id + "/Roadmap")}>
                {o.title} →
              </button>
            </article>
          ))}
          <button onClick={() => go("My Goals")}>Manage goals</button>
        </section>
      );
    case "Analytics":
      return <Analytics w={w} />;
    case "Settings":
      return <Settings w={w} />;
    case "Study Planner":
    case "Notes":
    case "Resources":
    case "Certificates":
    case "Saved for Later":
      return <Records w={w} kind={page} />;
    default:
      return (
        <>
          <div className="flex">
            <div className="grow">
              <small>{day}</small>
              <h1>
                Good{" "}
                {hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}
                {p.preferred || p.name ? ", " + (p.preferred || p.name) : ""}.
              </h1>
              {
                d.entries.filter(
                  (e) =>
                    e.kind === "Study Planner" && e.date === day && !e.done,
                ).length
              }{" "}
              activities left today
            </div>
            <button onClick={() => w.wizard(fresh(p))}>+ New goal</button>
          </div>
          {primary ? (
            <Card hero w={w} g={primary} />
          ) : (
            <button onClick={() => go("My Goals")}>
              Choose a primary goal in Actions
            </button>
          )}
          <Analytics compact w={w} />
          <div className="cards">
            <Records w={w} kind="Study Planner" todayOnly />
            <Feed w={w} />
          </div>
        </>
      );
  }
}
export function Studio() {
  const w = useWorkspace(),
    { d, show, save, page, go } = w,
    p = d.settings,
    [drawer, set] = useState(false);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(false);
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        if (!w.modal) show("search");
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [w.modal]);
  const focus = page === "Focus" && d.timer;
  return (
    <div
      className={
        "studio " +
        p.theme +
        (p.reduced ? " reduced" : "") +
        (p.compact ? " compact" : "") +
        (drawer ? " drawer" : "") +
        (focus ? " solo" : "")
      }
    >
      {!focus && (
        <>
          <aside>
            <h2>
              <Mountain />
              <span>Studytrail</span>
            </h2>
            {pages.map((k, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={k}
                  title={k}
                  aria-label={k}
                  aria-current={page === k ? "page" : undefined}
                  onClick={() => {
                    go(k);
                    set(false);
                  }}
                >
                  <Icon />
                  <span>{k}</span>
                </button>
              );
            })}
          </aside>
          {drawer && (
            <button
              className="shade"
              aria-label="Close navigation"
              onClick={() => set(false)}
            />
          )}
          <header>
            <button
              title="Navigation"
              onClick={() =>
                innerWidth <= 800
                  ? set(!drawer)
                  : save({ settings: { ...p, compact: !p.compact } })
              }
            >
              <PanelLeft />
            </button>
            <b className="grow">
              {page}
              {w.g && " / " + w.tab}
            </b>
            <small>Guest · {w.error ? "Unsaved" : "Saved locally"}</small>
            <button title="Search (Ctrl K)" onClick={() => show("search")}>
              <Search />
            </button>
            <button title="Notifications" onClick={() => show("inbox")}>
              <Bell />
            </button>
            <button
              title="Theme"
              onClick={() =>
                save({
                  settings: {
                    ...p,
                    theme:
                      p.theme === "Dark" ||
                      (p.theme === "System" &&
                        matchMedia("(prefers-color-scheme:dark)").matches)
                        ? "Light"
                        : "Dark",
                  },
                })
              }
            >
              <Sun />
            </button>
            <button className="primary" onClick={() => show("quick")}>
              + Quick add
            </button>
          </header>
        </>
      )}
      <main>
        {w.error && <p role="alert">{w.error}</p>}
        {!focus && d.timer && (
          <button onClick={() => go("Focus")}>Return to focus session</button>
        )}
        {focus ? (
          <Focus w={w} />
        ) : (
          <Content key={w.page + w.tab + w.g?.id} w={w} />
        )}
      </main>
      {w.modal && <Modal key={w.modal} w={w} />}{" "}
      {w.toast && <output>{w.toast}</output>}
    </div>
  );
}
