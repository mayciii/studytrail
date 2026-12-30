import { useState } from "react";
import { fresh, recordOf, today, type Entry } from "./model";
import { fields, Select } from "./forms";
import { shift, diff, download, elapsed, stats } from "./learning";
import type { W } from "./useWorkspace";
export function GoalPicker({
  w,
  value,
  set,
}: {
  w: W;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <select
      aria-label="Goal"
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">All goals / general</option>
      {w.d.goals.map((g) => (
        <option key={g.id} value={g.id}>
          {g.title}
        </option>
      ))}
    </select>
  );
}
export function Editor({ w }: { w: W }) {
  const [e, set] = useState(w.entry!),
    { d, day } = w,
    k = e.kind,
    n = k === "Notes",
    c = k === "Certificates",
    p = k === "Study Planner",
    l = k === "Saved for Later";
  function save(v: Entry, auto = false) {
    const creating = !d.entries.some((o) => o.id === v.id);
    if (
      w.save(
        {
          entries: [
            { ...v, updatedAt: Date.now() },
            ...d.entries.filter((o) => o.id !== v.id),
          ],
        },
        auto ? "" : "Saved",
        creating && c ? "Recorded certificate · " + v.title : undefined,
        v.goal,
      ) &&
      !auto
    )
      w.show("");
  }
  function change(v: Entry) {
    set(v);
    if (n && v.title.trim()) save(v, true);
  }
  const f = fields(e, change);
  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        save(e);
      }}
    >
      <h2>{k}</h2>
      <div className="grid">
        {f("title", "Title", "", "", true)}
        {!l && (
          <>
            <label>
              Goal
              <GoalPicker
                w={w}
                value={e.goal}
                set={(goal) => change({ ...e, goal, item: "" })}
              />
            </label>
            <label>
              Learning item
              <select
                value={e.item}
                onChange={(ev) => change({ ...e, item: ev.target.value })}
              >
                <option value="">General</option>
                {d.goals
                  .find((g) => g.id === e.goal)
                  ?.items.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {(c || l) && f("provider", c ? "Issuer" : "Platform")}
        {!n &&
          !p &&
          f(
            "url",
            c ? "Verification URL" : "URL",
            "url",
            "",
            k === "Resources",
          )}
        {(l || p || c) &&
          f(
            "date",
            l ? "Enrollment deadline" : c ? "Issue date" : "Date",
            "date",
            "",
            p || c,
          )}
        {p && f("time", "Start time", "time", "", true)}
        {(p || l) && f("minutes", "Estimated minutes")}
        {c && (
          <>
            {f("expires", "Expiration", "date")}
            {f("credential", "Credential ID")}
          </>
        )}
        {l && (
          <>
            {f("priority", "Priority", "", "Low|Medium|High")}
            {f("cost", "Cost", "", "Free|Paid")}
          </>
        )}
        {(l || k === "Resources") && f("category", "Category")}
        {n && (
          <>
            {f("favorite", "Favorite")}
            {f("pinned", "Pinned")}
          </>
        )}
        {!p && f("tags", c ? "Skills" : "Tags")}
      </div>
      {f(
        "text",
        l ? "Reason" : n ? "Note · autosaves with a title" : "Notes",
        "area",
      )}
      <button className="primary">Save</button>
    </form>
  );
}
export function Records({
  w,
  kind,
  goal = "",
  todayOnly = false,
}: {
  w: W;
  kind: Entry["kind"];
  goal?: string;
  todayOnly?: boolean;
}) {
  const { d, day } = w,
    p = kind === "Study Planner",
    l = kind === "Saved for Later",
    c = kind === "Certificates";
  const [filter, set] = useState(goal),
    [q, search] = useState(""),
    [view, choose] = useState(todayOnly ? "Today" : "Agenda"),
    [date, pick] = useState(day),
    [sort, order] = useState("Updated"),
    [arch, archive] = useState(false);
  const rows = d.entries
    .filter(
      (e) =>
        e.kind === kind &&
        (!filter || e.goal === filter) &&
        e.archived === arch &&
        [e.title, e.text, e.provider, e.tags, e.category]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      p || sort === "Date"
        ? (a.date + a.time).localeCompare(b.date + b.time)
        : sort === "Title"
          ? a.title.localeCompare(b.title)
          : Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt,
    );
  const g = d.goals.find((o) => o.id === filter),
    start =
      view === "Weekly"
        ? shift(date, -((new Date(date).getUTCDay() + 6) % 7))
        : date.slice(0, 8) + "01";
  const dates =
    view === "Today"
      ? [day]
      : view === "Agenda"
        ? [""]
        : Array.from(
            {
              length:
                view === "Weekly"
                  ? 7
                  : new Date(
                      Date.UTC(+date.slice(0, 4), +date.slice(5, 7), 0),
                    ).getUTCDate(),
            },
            (_, i) => shift(start, i),
          );
  function row(e: Entry) {
    const v = d.goals.find((o) => o.id === e.goal),
      x = v?.items.find((o) => o.id === e.item),
      left = Math.ceil(
        (e.createdAt + d.settings.wait * 3600000 - w.now) / 3600000,
      );
    function patch(a: Partial<Entry>) {
      w.save({
        entries: d.entries.map((o) =>
          o === e ? { ...e, ...a, updatedAt: Date.now() } : o,
        ),
      });
    }
    return (
      <article key={e.id}>
        <div className="flex">
          {p && (
            <input
              aria-label={e.title}
              type="checkbox"
              checked={e.done}
              onChange={() => patch({ done: !e.done })}
            />
          )}
          <b className="grow">
            {e.pinned && "Pinned · "}
            {e.favorite && "★ "}
            {e.title}
          </b>
          {e.url && (
            <a href={e.url} target="_blank" rel="noreferrer">
              Open ↗
            </a>
          )}
        </div>
        <small>
          {v?.title} {x?.title} {e.provider} {e.category} {e.date} {e.time}{" "}
          {e.minutes ? e.minutes + " min" : ""} {e.tags} {e.credential}
        </small>
        {c && e.expires && (
          <p>
            Expires {e.expires}{" "}
            {diff(e.expires, day) <= 30 ? "· Check renewal" : ""}
          </p>
        )}
        {l && (
          <p>
            {e.priority} · {e.cost} · Saved{" "}
            {today(d.settings.zone, e.createdAt)} ·{" "}
            {left > 0 ? left + "h until review" : "Ready for review"}{" "}
            {e.date && diff(e.date, day) <= 7
              ? "· Check enrollment deadline"
              : ""}
          </p>
        )}
        {kind === "Notes" && (
          <small> Updated {new Date(e.updatedAt).toLocaleString()}</small>
        )}
        <p className="copy">{e.text}</p>
        <div className="flex">
          {p && v && <button onClick={() => w.focus(v, x)}>Focus</button>}
          <button onClick={() => w.add(e)}>{p ? "Reschedule" : "Edit"}</button>
          {l && (
            <>
              <button
                onClick={() =>
                  w.wizard(
                    {
                      ...(e.draft ?? fresh(d.settings)),
                      title: e.title,
                      provider: e.provider,
                      url: e.url,
                      category: e.category,
                      priority: e.priority,
                      hours: e.minutes / 60,
                      motivation: e.text,
                      status: "Planned",
                    },
                    e.id,
                  )
                }
              >
                Convert to goal
              </button>
              <button onClick={() => patch({ createdAt: w.now })}>
                Keep for later
              </button>
              <button onClick={() => patch({ archived: !arch })}>
                {arch ? "Restore" : "Archive"}
              </button>
            </>
          )}
          <button
            onClick={() => {
              if (confirm("Remove " + e.title + "?"))
                w.save({ entries: d.entries.filter((o) => o !== e) });
            }}
          >
            Remove
          </button>
        </div>
      </article>
    );
  }
  return (
    <section>
      <div className="flex">
        <h2 className="grow">{todayOnly ? "Today’s plan" : kind}</h2>
        <button
          onClick={() =>
            w.add({
              ...recordOf(kind, "", filter),
              date: p || c ? day : "",
              time: p ? d.settings.time : "",
              minutes: p ? d.settings.daily : 0,
            })
          }
        >
          + Add
        </button>
      </div>
      {!todayOnly && (
        <div className="flex">
          <input
            placeholder="Search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {!goal && !l && <GoalPicker w={w} value={filter} set={set} />}
          {l && (
            <button onClick={() => archive(!arch)}>
              {arch ? "Current" : "Archived"}
            </button>
          )}
          {p ? (
            <>
              <Select
                label="Period"
                options={["Today", "Weekly", "Monthly", "Agenda"]}
                value={view}
                set={choose}
              />
              <input
                aria-label="Calendar date"
                type="date"
                value={date}
                onChange={(e) => pick(e.target.value || day)}
              />
              {g && (
                <>
                  <button onClick={() => w.wizard(g)}>Availability</button>
                  <button
                    onClick={() => {
                      try {
                        if (confirm("Replace incomplete future plans?"))
                          w.save(
                            { entries: w.regenerate(g) },
                            "Schedule updated",
                          );
                      } catch {
                        alert("Plan exceeds capacity");
                      }
                    }}
                  >
                    Regenerate
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <Select
                label="Sort"
                options={["Updated", "Title", "Date"]}
                value={sort}
                set={order}
              />
              <button onClick={() => download(kind + ".json", rows)}>
                Export
              </button>
            </>
          )}
        </div>
      )}
      <div className={dates.length > 1 ? "calendar" : ""}>
        {dates.map((t) => {
          const a = rows.filter((e) => !t || e.date === t);
          return (
            <div key={t}>
              {dates.length > 1 && <b>{t}</b>}
              {a.length ? (
                a.map(row)
              ) : (
                <p>
                  {dates.length > 1
                    ? "—"
                    : p
                      ? "No sessions planned."
                      : "Nothing here yet."}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
export function Focus({ w }: { w: W }) {
  const { d, day, now } = w,
    t = d.timer!,
    g = d.goals.find((o) => o.id === t.goal),
    x = g?.items.find((o) => o.id === t.item);
  const [end, finish] = useState(false),
    [rating, rate] = useState("Unrated"),
    [done, mark] = useState(false);
  const ms = elapsed(t, now),
    rest = Math.max(0, t.until - now),
    seconds = Math.ceil((rest || t.length * 60000 - ms) / 1000);
  const patch = (p: Partial<typeof t>) => w.save({ timer: { ...t, ...p } });
  return (
    <section className="focus">
      <button onClick={() => w.go("Dashboard")}>Exit focus</button>
      {end && <button onClick={() => finish(false)}>Return to timer</button>}
      <p>{g?.title}</p>
      <h1>{x?.title || "Independent study"}</h1>
      {end ? (
        <>
          <h2>
            {day} · {(ms / 60000).toFixed(2)} minutes
          </h2>
          <Select
            label="Productivity"
            value={rating}
            set={rate}
            options={["Unrated", "1", "2", "3", "4", "5"]}
          />
          {x && g && !g.items.some((o) => o.parent === x.id) && (
            <label>
              <input
                type="checkbox"
                checked={done}
                onChange={() => mark(!done)}
              />
              Complete activity
            </label>
          )}
        </>
      ) : (
        <>
          <h1 className="digits">
            {rest ? "Break · " : ""}
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </h1>
          {!t.start && !ms && (
            <div className="flex">
              {[15, 25, 45, 60].map((v) => (
                <button key={v} onClick={() => patch({ length: v })}>
                  {v}
                </button>
              ))}
              <input
                aria-label="Custom minutes"
                type="number"
                min="1"
                key={t.length}
                defaultValue={t.length}
                onBlur={(e) => patch({ length: +e.target.value })}
              />
            </div>
          )}
          <div className="flex">
            {seconds > 0 && (
              <button
                className="primary"
                onClick={() =>
                  patch(
                    t.start
                      ? { elapsed: elapsed(t), start: 0 }
                      : { start: Date.now(), until: 0 },
                  )
                }
              >
                {t.start ? "Pause" : ms ? "Resume" : "Start"}
              </button>
            )}
            <button
              onClick={() =>
                patch({
                  elapsed: elapsed(t),
                  start: 0,
                  until: Date.now() + d.settings.rest * 60000,
                })
              }
            >
              Break
            </button>
            <button
              onClick={() => {
                if (confirm("Reset elapsed time?"))
                  patch({ elapsed: 0, start: 0, until: 0 });
              }}
            >
              Reset
            </button>
            <button
              disabled={!ms}
              onClick={() => {
                patch({ elapsed: elapsed(t), start: 0 });
                finish(true);
              }}
            >
              End session
            </button>
            <label>
              <input
                type="checkbox"
                checked={t.pomodoro}
                onChange={() => patch({ pomodoro: !t.pomodoro })}
              />
              Pomodoro · break after saving
            </label>
          </div>
        </>
      )}
      <label>
        Session notes & reflection
        <textarea
          value={t.note}
          onChange={(e) => patch({ note: e.target.value })}
        />
      </label>
      {end && (
        <button
          className="primary"
          onClick={() => {
            const e = {
              ...recordOf("Session", x?.title || "Study", t.goal, t.item),
              id: t.id,
              minutes: ms / 60000,
              date: day,
              text: t.note,
              rating: Number(rating) || 0,
            };
            if (
              w.save(
                {
                  timer: t.pomodoro
                    ? {
                        ...t,
                        id: recordOf("Session", "").id,
                        elapsed: 0,
                        note: "",
                        until: Date.now() + d.settings.rest * 60000,
                      }
                    : null,
                  entries: [e, ...d.entries.filter((o) => o.id !== t.id)],
                  ...(done &&
                    g &&
                    x && { goals: w.goals(w.complete(g, x, true)) }),
                },
                "Session saved",
              )
            ) {
              finish(false);
              mark(false);
              rate("Unrated");
              if (!t.pomodoro) w.go("Dashboard");
            }
          }}
        >
          Save session
        </button>
      )}
      <p>
        Next ·{" "}
        {(g && stats(g).left.find((o) => o !== x)?.title) ||
          "No other required tasks"}
      </p>
      <button
        onClick={() => {
          if (confirm("Discard current session?")) {
            w.save({ timer: null });
            w.go("Dashboard");
          }
        }}
      >
        Discard session
      </button>
    </section>
  );
}
