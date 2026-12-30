import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { phases as basePhases, practice, tasks as baseTasks } from "./data";
import { scene } from "./art";
import "./style.css";
const brand = (
  <strong>
    <svg width="34" height="34" viewBox="0 0 34 34">
      <rect width="34" height="34" rx="10" fill="#154a39" />
      <path d="M5 24L14 10 19 18 23 12 30 24H5" fill="#d3efbc" />
      <circle cx="21" cy="8" r="3" fill="#ffbb72" />
    </svg>
    Studytrail
  </strong>
);
import { type Progress } from "./storage";
function Timer() {
  const [min, setMin] = useState(45),
    [left, setLeft] = useState(2700),
    [end, setEnd] = useState(0);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      let s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (!s) setEnd(0);
    }, 250);
    return () => clearInterval(id);
  }, [end]);
  function reset(v: number) {
    setEnd(0);
    setMin(v);
    setLeft(v * 60);
  }
  return (
    <div className="card">
      <div className="row">
        <b>Focus timer</b>
        <select
          aria-label="Session length"
          value={min}
          onChange={(e) => reset(+e.target.value)}
        >
          {[15, 25, 45, 60].map((v) => (
            <option key={v} value={v}>
              {v} min
            </option>
          ))}
        </select>
      </div>
      <div className="clock">
        {[Math.floor(left / 60), left % 60]
          .map((x) => String(x).padStart(2, "0"))
          .join(":")}
      </div>
      <div className="actions">
        <button
          className="green"
          onClick={() => {
            if (!left) setLeft(min * 60);
            setEnd(end ? 0 : Date.now() + (left || min * 60) * 1000);
          }}
        >
          {end
            ? "Pause"
            : left === min * 60
              ? "Start timer"
              : left
                ? "Resume"
                : "Start again"}
        </button>
        <button onClick={() => reset(min)}>Reset</button>
      </div>
    </div>
  );
}
import { Account, type Workspace } from "./account";
import { decode, track } from "./profile";
import { Certificates, Insights } from "./extras";
function App({ profile, update }: Workspace) {
  const state = profile.progress;
  const phases = [
    ...basePhases,
    ...(profile.custom.length ? [["Flexible", "My learning goals", ""]] : []),
  ];
  const tasks = [
    ...baseTasks,
    ...profile.custom.map((name) => ({ name, p: basePhases.length })),
  ].map((t, i) => ({ ...t, name: profile.titles[i] || t.name }));
  const [done, later, bonus, notes, week] = state;
  const [page, go] = useState(0),
    [filter, change] = useState("All"),
    [editing, edit] = useState(-1);
  const dialog = useRef<HTMLDialogElement>(null);
  function save(next: Progress) {
    update(track(profile, next));
  }
  function mark(i: number) {
    save([{ ...done, [i]: !done[i] }, later, bonus, notes, week]);
  }
  const n = tasks.findIndex((_, i) => !done[i]),
    p = tasks[n]?.p,
    total = tasks.filter((_, i) => done[i]).length;
  const current = tasks.filter((t) => t.p === p);
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const k = date.toDateString();
  function backup() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(profile)], { type: "application/json" }),
    );
    a.download = "studytrail.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  return (
    <>
      <header>
        {brand}
        <nav>
          {[
            "Roadmap",
            "Weekly plan",
            "Saved for later",
            "Activity",
            "Certificates",
          ].map((x, i) => (
            <button
              key={x}
              className={page === i ? "active" : ""}
              onClick={() => go(i)}
            >
              {x}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <div className="ey">2027 / Business Analytics</div>
        <h1>
          {
            [
              "Data Science & AI",
              "Weekly plan",
              "Saved for later",
              "Activity",
              "Certificates",
            ][page]
          }
        </h1>
        <div hidden={page !== 0}>
          <section className="hero">
            <span dangerouslySetInnerHTML={{ __html: scene }} />
            <article>
              <div className="ey">
                {n < 0
                  ? "Roadmap complete"
                  : "Today's focus / " +
                    (p ? "Step " : "Course ") +
                    (current.indexOf(tasks[n]) + 1) +
                    " of " +
                    current.length}
              </div>
              <h2>{tasks[n]?.name || "All six phases complete"}</h2>
              <p>{phases[p]?.[1] || "Review your portfolio."}</p>
              <div className="actions">
                {[0, 2].includes(p) && (
                  <a
                    target="_blank"
                    rel="noopener"
                    href={
                      "https://www.datacamp.com/tracks/" +
                      (p ? "" : "associate-") +
                      "data-scientist-in-python"
                    }
                  >
                    Open DataCamp ↗
                  </a>
                )}
                {n >= 0 && (
                  <button onClick={() => mark(n)}>✓ Mark complete</button>
                )}
              </div>
            </article>
          </section>
          <div className="grid">
            <section>
              <div className="row">
                <h2>Learning path</h2>
                <select
                  aria-label="Filter steps"
                  value={filter}
                  onChange={(e) => change(e.target.value)}
                >
                  {["All", "Remaining", "Completed"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
              {phases.map(([date, title], j) => {
                const ids = tasks
                    .map((_, i) => i)
                    .filter((i) => tasks[i].p === j),
                  count = ids.filter((i) => done[i]).length,
                  shown = ids.filter(
                    (i) =>
                      filter === "All" ||
                      !!done[i] === (filter === "Completed"),
                  );
                return (
                  <details key={j} open={p === j}>
                    <summary>
                      <i>{count === ids.length ? "✓" : "0" + (j + 1)}</i>
                      <b>
                        {title}
                        <small>{date}</small>
                      </b>
                      {count}/{ids.length}
                    </summary>
                    {shown.length === 0 && (
                      <p className="item">No matching steps.</p>
                    )}
                    {shown.map((i) => (
                      <div className="item" key={i}>
                        <input
                          id={"t" + i}
                          type="checkbox"
                          checked={!!done[i]}
                          onChange={() => mark(i)}
                        />
                        <b>
                          <label
                            className={done[i] ? "done" : ""}
                            htmlFor={"t" + i}
                          >
                            {tasks[i].name}
                          </label>
                        </b>
                        {n === i && <span className="tag">Current</span>}
                        <button
                          className="plain"
                          onClick={() => {
                            edit(i);
                            dialog.current?.showModal();
                          }}
                        >
                          {notes[i] ? "Edit notes" : "+ Notes"}
                        </button>
                      </div>
                    ))}
                  </details>
                );
              })}
              <details>
                <summary>
                  <b>
                    DataCamp bonus practice
                    <small>Optional · separate from roadmap progress</small>
                  </b>
                  {practice.filter((_, i) => bonus[i]).length}/12
                </summary>
                {practice.map((x, i) => (
                  <label key={x} className="item">
                    <input
                      type="checkbox"
                      checked={!!bonus[i]}
                      onChange={() =>
                        save([
                          done,
                          later,
                          { ...bonus, [i]: !bonus[i] },
                          notes,
                          week,
                        ])
                      }
                    />
                    {x}
                  </label>
                ))}
              </details>
            </section>
            <aside>
              <div className="card">
                <div className="row">
                  <b>Overall progress</b>
                  <b>{Math.round((total * 100) / tasks.length)}%</b>
                </div>
                <progress value={total} max={tasks.length} />
                <small>
                  {total} of {tasks.length} steps complete
                </small>
              </div>
              <Timer />
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  const name = String(
                    new FormData(e.currentTarget).get("goal"),
                  ).trim();
                  if (name) {
                    update({ ...profile, custom: [...profile.custom, name] });
                    e.currentTarget.reset();
                    change("All");
                  }
                }}
              >
                <b>Custom roadmap</b>
                <input
                  required
                  name="goal"
                  maxLength={150}
                  placeholder="Add a personal goal"
                />
                <button>Add to learning path</button>
                <small>Rename any step by opening its notes.</small>
              </form>
            </aside>
          </div>
        </div>
        {page === 1 && (
          <>
            <p>Week of {k} · 6 hours planned</p>
            <div className="card">
              {[
                "Monday|DataCamp lesson|45 min",
                "Tuesday|Recreate an example without hints|45 min",
                "Wednesday|Continue your course|45 min",
                "Thursday|Try an independent exercise|45 min",
                "Friday|Apply a skill to your project|1 hour",
                "Saturday|Build, test and document|2 hours",
                "Sunday|Rest|",
              ].map((x, i) => {
                const [day, title, time] = x.split("|");
                return (
                  <label key={day} className="item">
                    <input
                      type="checkbox"
                      checked={!!week[k + i]}
                      onChange={() =>
                        save([
                          done,
                          later,
                          bonus,
                          notes,
                          { ...week, [k + i]: !week[k + i] },
                        ])
                      }
                    />
                    <b>
                      {day}
                      <small>{title}</small>
                    </b>
                    {time}
                  </label>
                );
              })}
            </div>
            <p>
              Try solving the problem yourself for 15 minutes before asking AI
              for a hint.
            </p>
          </>
        )}
        {page === 2 && (
          <>
            <p>
              Give new courses 48 hours before deciding whether to take them.
            </p>
            <form
              className="card"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  title = String(f.get("title")).trim();
                if (title) {
                  save([
                    done,
                    [...later, [title, String(f.get("url")), Date.now()]],
                    bonus,
                    notes,
                    week,
                  ]);
                  e.currentTarget.reset();
                }
              }}
            >
              <input
                name="title"
                required
                maxLength={120}
                placeholder="Course or certification"
              />
              <input
                name="url"
                type="url"
                pattern="https?://.+"
                placeholder="https://… (optional)"
              />
              <button className="green">Save for later</button>
            </form>
            {later.map(([a, u, t], i) => (
              <div key={t} className="card item">
                <b>
                  {a}
                  <small>
                    {Date.now() - t >= 172800000
                      ? "Ready to review"
                      : "Review after " +
                        new Date(t + 172800000).toLocaleString()}
                  </small>
                </b>
                {u && (
                  <a target="_blank" rel="noopener" href={u}>
                    Open ↗
                  </a>
                )}
                <button
                  onClick={() => {
                    if (confirm("Remove this item?"))
                      save([
                        done,
                        later.filter((_, j) => j !== i),
                        bonus,
                        notes,
                        week,
                      ]);
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </>
        )}
        {page === 3 && <Insights profile={profile} />}
        {page === 4 && <Certificates profile={profile} update={update} />}
      </main>
      <footer>
        <small>Backups include your personal notes. Keep them private.</small>
        <div className="actions">
          <button onClick={backup}>Export backup</button>
          <button onClick={() => document.getElementById("file")?.click()}>
            Import
          </button>
          <input
            hidden
            id="file"
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const next = decode(JSON.parse(await file.text()));
                if (confirm("Replace current progress with this backup?"))
                  update(next);
              } catch {
                alert("Choose a valid Studytrail backup.");
              }
            }}
          />
        </div>
      </footer>
      <dialog ref={dialog} onClose={() => edit(-1)}>
        <form
          key={editing}
          onSubmit={(e) => {
            e.preventDefault();
            const title = String(
              new FormData(e.currentTarget).get("title"),
            ).trim();
            if (!title) return;
            update({
              ...profile,
              titles: { ...profile.titles, [editing]: title },
              progress: [
                done,
                later,
                bonus,
                {
                  ...notes,
                  [editing]: String(new FormData(e.currentTarget).get("note")),
                },
                week,
              ],
            });
            dialog.current?.close();
          }}
        >
          <label>
            Step name
            <input
              name="title"
              maxLength={150}
              required
              defaultValue={tasks[editing]?.name}
            />
          </label>
          <textarea
            aria-label="Study notes"
            name="note"
            defaultValue={notes[editing] || ""}
          />
          <div className="row">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="green">Save notes</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Account>{(w) => <App {...w} />}</Account>,
);
