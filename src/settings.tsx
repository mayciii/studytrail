import { useState } from "react";
import { blank, backup, merge, fresh, type Data } from "./model";
import { download, diff, stats, importItems } from "./learning";
import { Days, fields } from "./forms";
import { GoalPicker } from "./records";
import type { W } from "./useWorkspace";
export function Settings({ w }: { w: W }) {
  const { d, save } = w,
    [p, set] = useState(d.settings),
    [data, preview] = useState<Data>(),
    f = fields(p, set);
  return (
    <>
      <section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save({ settings: p }, "Settings saved");
          }}
        >
          <h2>Personal workspace</h2>
          <div className="grid">
            {f("name", "Display name")}
            {f("preferred", "Preferred name")}
            {f("specialization", "Specialization")}
            {f("objective", "Learning objective")}
            {f(
              "zone",
              "IANA time zone",
              "text",
              Intl.supportedValuesOf("timeZone").join("|"),
            )}
            {f("theme", "Theme", "", "System|Light|Dark")}
            {f("compact", "Collapse sidebar")}
            {f("reduced", "Reduce motion")}
            {f("daily", "Daily minutes")}
            {f("weekly", "Weekly target · min")}
            {f("focus", "Focus minutes")}
            {f("rest", "Break minutes")}
            {f("time", "Study time", "time")}
            {f("wait", "Review delay · hours")}
          </div>
          <Days value={p.days} set={(days) => set({ ...p, days })} />
          <h3>Reminders while open</h3>
          <div className="flex">
            {[
              "Deadlines",
              "Sessions",
              "Expiration",
              "Review",
              "Activity",
              "Weekly",
            ].map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={!p.muted.includes(k)}
                  onChange={() =>
                    set({
                      ...p,
                      muted: p.muted.includes(k)
                        ? p.muted.filter((x) => x !== k)
                        : [...p.muted, k],
                    })
                  }
                />
                {k}
              </label>
            ))}
          </div>
          <button className="primary">Save preferences</button>
        </form>
        <label>
          Primary goal
          <GoalPicker
            w={w}
            value={d.primary}
            set={(primary) => save({ primary })}
          />
        </label>
      </section>
      <section>
        <h2>Data management</h2>
        <label>
          Import roadmap as reusable template
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const raw = await f.text(),
                  v = JSON.parse(raw),
                  items = importItems(raw, "JSON");
                save(
                  {
                    templates: [
                      ...d.templates,
                      {
                        ...fresh(p),
                        title: v.title || f.name,
                        provider: v.provider || "Personal",
                        url: v.url || "",
                        description: v.description || "",
                        objectives: v.objectives || "",
                        items,
                      },
                    ],
                  },
                  "Template imported",
                );
              } catch {
                alert("Choose an exported Studytrail goal or roadmap.");
              }
            }}
          />
        </label>
        <div className="flex">
          {d.goals.map((g) => (
            <button
              key={g.id}
              onClick={() =>
                download("goal.json", {
                  ...g,
                  records: d.entries.filter((e) => e.goal === g.id),
                })
              }
            >
              Export {g.title}
            </button>
          ))}
        </div>
        <p>
          Local data lives in this browser on this device. Export regularly.
          Account mode uses the original tracker separately.
        </p>
        <a href="?account">Account & original tracker</a>
        <div className="flex">
          <button onClick={() => download("studytrail.json", d)}>
            Export all
          </button>
          <button
            onClick={() => {
              if (
                confirm(
                  "Erase the current workspace, including all goals and sessions? Export first.",
                )
              )
                save(blank(), "Workspace reset");
            }}
          >
            Reset workspace
          </button>
        </div>
        <label>
          Restore JSON backup
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              preview(undefined);
              try {
                const file = e.target.files?.[0];
                if (file) preview(backup(await file.text()));
              } catch {
                alert("Invalid backup. No changes made.");
              }
            }}
          />
        </label>
        {data && (
          <>
            <p>
              {data.goals.length} goals ·{" "}
              {data.entries.filter((x) => x.kind === "Session").length} sessions
              · {data.entries.filter((x) => x.kind === "Certificates").length}{" "}
              certificates. Merge keeps current records with matching IDs,
              settings and timer.
            </p>
            {["Merge", "Replace"].map((a) => (
              <button
                key={a}
                onClick={() => {
                  if (confirm(a + " workspace data?")) {
                    save(a === "Merge" ? merge(d, data) : data, "Restored");
                    preview(undefined);
                    w.go("Dashboard");
                  }
                }}
              >
                {a}
              </button>
            ))}
          </>
        )}
      </section>
    </>
  );
}
export function Inbox({ w }: { w: W }) {
  const { d, day } = w,
    rows: { k: string; title: string; id: string }[] = [];
  function push(k: string, title: string, id: string) {
    if (!d.settings.muted.includes(k) && !d.hidden.includes(id))
      rows.push({ k, title, id });
  }
  for (const g of d.goals)
    if (
      g.status === "Active" &&
      g.target &&
      diff(g.target, day) <= 7 &&
      stats(g).pct < 100
    )
      push("Deadlines", g.title + " due " + g.target, g.id + g.target);
  for (const e of d.entries) {
    if (e.kind === "Study Planner" && !e.done && e.date <= day)
      push(
        "Sessions",
        (e.date < day ? "Overdue · " : "Today · ") + e.title + " " + e.time,
        e.id + e.date,
      );
    if (e.kind === "Certificates" && e.expires && diff(e.expires, day) <= 30)
      push("Expiration", e.title + " · " + e.expires, e.id + e.expires);
    if (
      e.kind === "Saved for Later" &&
      !e.archived &&
      w.now - e.createdAt >= d.settings.wait * 3600000
    )
      push("Review", "Ready · " + e.title, e.id + e.createdAt);
    if (
      e.kind === "Activity" &&
      e.title.startsWith("Completed") &&
      diff(day, e.date) < 7
    )
      push("Activity", e.title, e.id);
  }
  const min = d.entries
    .filter((o) => o.kind === "Session" && diff(day, o.date) < 7)
    .reduce((n, o) => n + o.minutes, 0);
  if (min && new Date(day).getUTCDay() === 0)
    push("Weekly", "This week · " + min.toFixed(1) + " minutes", day);
  return (
    <>
      <h2>Notifications</h2>
      {rows.length ? (
        <button
          onClick={() =>
            w.save({
              read: [...new Set([...d.read, ...rows.map((x) => x.id)])],
            })
          }
        >
          Mark all read
        </button>
      ) : (
        <p>You’re caught up.</p>
      )}
      {rows.map((r) => (
        <article key={r.id}>
          {r.title}{" "}
          {!d.read.includes(r.id) && (
            <button onClick={() => w.save({ read: [...d.read, r.id] })}>
              Mark read
            </button>
          )}
          <button onClick={() => w.save({ hidden: [...d.hidden, r.id] })}>
            Dismiss
          </button>
        </article>
      ))}
    </>
  );
}
