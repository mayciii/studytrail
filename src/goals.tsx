import { useState } from "react";
import { Target } from "lucide-react";
import { scene } from "./art";
import { fresh, template, stamp, copy, recordOf, type Goal } from "./model";
import { stats, diff, download, schedule } from "./learning";
import type { W } from "./useWorkspace";
import { Select } from "./forms";
export function state(g: Goal) {
  return g.status === "Archived"
    ? "Archived"
    : stats(g).pct === 100
      ? "Completed"
      : g.status;
}
export function Feed({ w, id }: { w: W; id?: string }) {
  const list = w.d.entries
    .filter(
      (e) => (!id || e.goal === id) && ["Activity", "Session"].includes(e.kind),
    )
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8);
  return (
    <section>
      <h2>Recent activity</h2>
      {!list.length && (
        <p>Complete a task or record study time to start your history.</p>
      )}
      {list.map((e) => (
        <article key={e.id}>
          <small>{e.date}</small>{" "}
          {e.kind === "Session" ? e.minutes.toFixed(1) + " min · " : ""}
          {e.title} {e.text}
        </article>
      ))}
    </section>
  );
}
export function Card({
  w,
  g,
  hero = false,
  detail = false,
}: {
  w: W;
  g: Goal;
  hero?: boolean;
  detail?: boolean;
}) {
  const { d, save, update, day, go } = w,
    s = stats(g),
    courses = g.items.filter((x) => x.kind === "Course"),
    count = courses.filter((x) => stats(g, x.id).pct === 100).length,
    path = "My Goals/" + g.id;
  const parent = g.items.find((x) => x.id === s.current?.parent),
    course = g.items.find((x) => x.id === parent?.parent) || parent;
  const days = diff(g.target, day),
    pace =
      s.pct === 100
        ? "Completed"
        : !g.target
          ? "Open"
          : days < 0
            ? "Overdue"
            : s.pct -
              (100 * diff(day, g.start)) / Math.max(1, diff(g.target, g.start));
  function action(a: string) {
    switch (a) {
      case "Details":
        return go(path);
      case "Roadmap":
        return go(path + "/Roadmap");
      case "Edit":
        return w.wizard(g);
      case "Primary":
        return save(
          { primary: g.id, goals: w.goals({ ...g, status: "Active" }) },
          "Primary updated",
        );
      case "Pause":
      case "Archive":
        if (confirm(a + " this goal?"))
          save({
            primary: d.primary === g.id ? "" : d.primary,
            goals: w.goals({
              ...g,
              status: a === "Pause" ? "Paused" : "Archived",
            }),
          });
        break;
      case "Resume":
        update({ ...g, status: "Active" });
        break;
      case "Duplicate": {
        const v = {
          ...g,
          ...stamp(),
          title: g.title + " copy",
          items: copy(
            g.items,
            confirm("Include progress? Cancel starts at zero."),
          ),
          stage: "",
          current: "",
          status: "Planned" as const,
        };
        save({ goals: w.goals(v) }, "Duplicated");
        go("My Goals/" + v.id);
        break;
      }
      case "Export":
        download("goal.json", {
          ...g,
          records: d.entries.filter((e) => e.goal === g.id),
        });
        break;
      case "Delete":
        if (
          confirm("Delete this goal, its sessions, plans and linked records?")
        ) {
          save({
            primary: d.primary === g.id ? "" : d.primary,
            goals: d.goals.filter((o) => o !== g),
            entries: d.entries.filter((e) => e.goal !== g.id),
            timer: d.timer?.goal === g.id ? null : d.timer,
          });
          go("My Goals");
        }
    }
  }
  return (
    <section
      className={hero ? "hero" : ""}
      style={{ borderTop: "4px solid " + g.color }}
    >
      {hero && (
        <div className="art" dangerouslySetInnerHTML={{ __html: scene }} />
      )}
      <div className="flex">
        <Target />
        <small className="grow">
          {hero ? "PRIMARY GOAL · " : ""}
          {g.provider} / {g.category} · {g.priority} · {state(g)}
        </small>
        <select
          aria-label="Goal actions"
          value=""
          onChange={(e) => action(e.target.value)}
        >
          <option value="">Actions</option>
          {[
            "Details",
            "Roadmap",
            "Edit",
            "Primary",
            g.status === "Active" ? "Pause" : "Resume",
            "Duplicate",
            "Export",
            "Archive",
            "Delete",
          ].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>
      <h2>
        <a href={"#" + path}>{g.title}</a>
      </h2>
      {detail && (
        <p>
          {g.description} · {g.difficulty} · From {g.start}
        </p>
      )}
      <b>{s.pct}%</b> · {count}/{courses.length} courses ·{" "}
      {courses.length - count} left
      <progress aria-label={g.title} max="100" value={s.pct} />
      <p>
        {course?.title}{" "}
        {s.current?.title ||
          (!s.required.length
            ? "Build your roadmap"
            : "Learning track completed")}
      </p>
      <small>
        {g.target && g.target + " · " + days + " days left · "}
        {typeof pace === "number"
          ? pace > 1
            ? "Ahead"
            : pace < -1
              ? "Behind"
              : "On track"
          : pace}{" "}
        ·{" "}
        {s.unknown
          ? "Unknown time for " + s.unknown + " items"
          : (s.known / 60).toFixed(1) + " h remaining"}
      </small>
      <div className="flex">
        {s.pct < 100 ? (
          <>
            <button className="primary" onClick={() => w.open(g, s.current)}>
              Continue learning
            </button>
            <button onClick={() => w.focus(g)}>Start focus</button>
          </>
        ) : (
          <button
            onClick={() =>
              w.add({
                ...recordOf("Certificates", g.title, g.id),
                provider: g.provider,
                date: day,
              })
            }
          >
            Record earned certificate
          </button>
        )}
        {g.url && (
          <a href={g.url} target="_blank" rel="noreferrer">
            Official course ↗
          </a>
        )}
      </div>
    </section>
  );
}
export function Overview({ w, g }: { w: W; g: Goal }) {
  let estimate = "No remaining activities";
  try {
    const s = schedule(g, w.day);
    if (s.finish)
      estimate =
        "Estimated finish " +
        s.finish +
        " · " +
        s.total +
        " minutes · " +
        s.unknown +
        " daily estimates" +
        (g.target
          ? " · " + Math.max(0, s.total - s.available) + " minutes short"
          : "");
  } catch {
    estimate = "Increase study availability";
  }
  return (
    <>
      <section>
        <h2>Learning objectives</h2>
        {g.objectives || "Edit goal to add objectives."}
        <p>
          {g.skills} {g.motivation}
        </p>
        {estimate}
        <p>
          {g.daily} min/day · {g.weekly} min/week at {g.time}
        </p>
        <Select
          label="Credential stage"
          options={[
            "",
            "Learning Track Completed",
            "Preparing for Examination",
            "Examination Scheduled",
            "Examination Passed",
            "Certificate Earned",
          ]}
          value={g.stage}
          set={(stage) => w.update({ ...g, stage })}
        />
        {g.items
          .filter((x) => x.kind === "Course")
          .map((x) => (
            <p key={x.id}>
              {x.title} · {stats(g, x.id).pct}%
            </p>
          ))}
      </section>
      <Feed w={w} id={g.id} />
    </>
  );
}
export function Goals({ w }: { w: W }) {
  const [q, search] = useState(""),
    [filters, set] = useState<Record<string, string>>({}),
    [sort, order] = useState("Created"),
    [list, view] = useState(false);
  const { d } = w,
    t = template(d.settings);
  function values(g: Goal) {
    return {
      Status: state(g),
      Platform: g.provider,
      Category: g.category,
      Priority: g.priority,
      Difficulty: g.difficulty,
      Progress:
        stats(g).pct === 100 ? "Finished" : stats(g).pct ? "Started" : "New",
    };
  }
  const rows = d.goals
    .filter(
      (g) =>
        g.title.toLowerCase().includes(q.toLowerCase()) &&
        Object.entries(values(g)).every(
          ([k, v]) => !filters[k] || filters[k] === k || v === filters[k],
        ),
    )
    .sort((a, b) =>
      sort === "Created"
        ? b.createdAt - a.createdAt
        : sort === "Updated"
          ? b.updatedAt - a.updatedAt
          : sort === "Deadline"
            ? (a.target || "z").localeCompare(b.target || "z")
            : sort === "Alphabetical"
              ? a.title.localeCompare(b.title)
              : (sort === "Highest" ? 1 : -1) * (stats(b).pct - stats(a).pct),
    );
  return (
    <>
      <div className="flex">
        <button className="primary" onClick={() => w.wizard(fresh(d.settings))}>
          + New goal
        </button>
        <button onClick={() => w.wizard(t)}>DataCamp template</button>
        <button onClick={() => view(!list)}>{list ? "Grid" : "List"}</button>
      </div>
      <div className="flex">
        <input
          placeholder="Find goals"
          onChange={(e) => search(e.target.value)}
        />
        {(Object.keys(values(t)) as (keyof ReturnType<typeof values>)[]).map(
          (k) => (
            <Select
              key={k}
              label={k}
              value={filters[k] || k}
              options={[k, ...d.goals.map((g) => values(g)[k])]}
              set={(v) => set({ ...filters, [k]: v })}
            />
          ),
        )}
        <Select
          label="Sort"
          value={sort}
          set={order}
          options={[
            "Created",
            "Updated",
            "Deadline",
            "Highest",
            "Lowest",
            "Alphabetical",
          ]}
        />
      </div>
      <div className={list ? "" : "cards"}>
        {rows.map((g) => (
          <Card key={g.id} w={w} g={g} />
        ))}
      </div>
      {!rows.length && <p>No matching goals.</p>}
    </>
  );
}
