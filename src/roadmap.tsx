import { useState } from "react";
import { Bookmark, Flag, BookOpen, FileText } from "lucide-react";
import {
  activity,
  tree,
  copy,
  rank,
  stamp,
  recordOf,
  type Goal,
  type Item,
} from "./model";
import { stats, branch } from "./learning";
import { ItemFields, Select } from "./forms";
import type { W } from "./useWorkspace";
export function Roadmap({ w, g }: { w: W; g: Goal }) {
  const [closed, set] = useState<string[]>([]),
    [filter, change] = useState("All"),
    [line, view] = useState(false);
  const xs = g.items,
    s = stats(g);
  function move(x: Item, y: Item, after = false) {
    if (x === y) return;
    const arr = xs.filter((o) => o !== x);
    arr.splice(arr.indexOf(y) + Number(after), 0, { ...x, parent: y.parent });
    if (tree.safeParse(arr).success) w.update({ ...g, items: arr });
    else alert("Choose a compatible level");
  }
  function render(parent = ""): React.ReactNode {
    return xs
      .filter((x) => x.parent === parent)
      .map((x, i, peers) => {
        const st = stats(g, x.id),
          group = xs.some((o) => o.parent === x.id),
          fold = closed.includes(x.id);
        if (
          filter !== "All" &&
          ![x, ...branch(xs, x.id)].some((o) =>
            filter === "Completed"
              ? o.done
              : filter === "Incomplete"
                ? !o.done
                : filter === "Bookmarks"
                  ? o.star
                  : o.review,
          )
        )
          return null;
        const patch = (p: Partial<Item>) =>
          w.update({
            ...g,
            items: xs.map((o) => (o === x ? { ...x, ...p } : o)),
          });
        return (
          <div
            key={x.id}
            className={
              "node " +
              (line ? "line " : "") +
              (s.current === x ? "current" : "")
            }
          >
            <div
              className="flex"
              draggable
              onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const a = xs.find(
                  (o) => o.id === e.dataTransfer.getData("text/plain"),
                );
                if (a) move(a, x, xs.indexOf(a) < xs.indexOf(x));
              }}
            >
              {group ? (
                <button
                  aria-expanded={!fold}
                  onClick={() =>
                    set(
                      fold
                        ? closed.filter((v) => v !== x.id)
                        : [...closed, x.id],
                    )
                  }
                >
                  {fold ? "+" : "−"}
                </button>
              ) : (
                <input
                  type="checkbox"
                  aria-label={x.title}
                  checked={x.done}
                  onChange={() => w.toggle(g, x)}
                />
              )}
              <button className="grow plain" onClick={() => w.open(g, x)}>
                <BookOpen />
                {i + 1}. {x.title}
              </button>
              <small>
                {x.kind} ·{" "}
                {group
                  ? st.done + "/" + st.required.length + " · " + st.pct + "%"
                  : x.done
                    ? "Completed"
                    : x.skip
                      ? "Skipped"
                      : x === s.current
                        ? "Current"
                        : "Upcoming"}{" "}
                {x.optional && "· Optional"} {x.review && "· Review"}{" "}
                {x.minutes ? x.minutes + " min" : ""}
              </small>
              {w.d.entries.some(
                (e) => e.kind === "Notes" && e.item === x.id && e.goal === g.id,
              ) && <FileText />}
              <button
                title="Bookmark"
                aria-pressed={x.star}
                onClick={() => patch({ star: !x.star })}
              >
                <Bookmark />
              </button>
              <button
                title="Review"
                aria-pressed={x.review}
                onClick={() => patch({ review: !x.review })}
              >
                <Flag />
              </button>
              {x.url && (
                <a href={x.url} target="_blank" rel="noreferrer">
                  Open
                </a>
              )}
              <select
                aria-label="Item actions"
                value=""
                onChange={(e) => {
                  switch (e.target.value) {
                    case "Edit":
                      return w.open(g, x, true);
                    case "Add child":
                      return w.open(g, activity("", "Lesson", x.id), true);
                    case "Up":
                      if (i) move(x, peers[i - 1]);
                      break;
                    case "Down":
                      if (peers[i + 1]) move(x, peers[i + 1], true);
                      break;
                    case "Skip / restore":
                      patch({ skip: !x.skip, done: false, completedAt: "" });
                      break;
                    case "Duplicate": {
                      const a = copy([x, ...branch(xs, x.id)]);
                      a[0].parent = x.parent;
                      w.update({ ...g, items: [...xs, ...a] });
                      break;
                    }
                    case "Delete":
                      if (confirm("Delete item and descendants?"))
                        w.update({
                          ...g,
                          items: xs.filter(
                            (o) => o !== x && !branch(xs, x.id).includes(o),
                          ),
                        });
                  }
                }}
              >
                <option value="">More</option>
                {[
                  "Edit",
                  "Up",
                  "Down",
                  "Duplicate",
                  ...(rank(x) < 2 ? ["Add child"] : []),
                  ...(group ? [] : ["Skip / restore"]),
                  "Delete",
                ].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            {!fold && render(x.id)}
          </div>
        );
      });
  }
  return (
    <section>
      <div className="flex">
        <button
          className="primary"
          onClick={() => w.open(g, activity(""), true)}
        >
          + Activity
        </button>
        <Select
          label="Filter"
          options={["All", "Completed", "Incomplete", "Bookmarks", "Review"]}
          value={filter}
          set={change}
        />
        <button onClick={() => view(!line)}>
          {line ? "Checklist" : "Timeline"}
        </button>
        <button onClick={() => set(closed.length ? [] : xs.map((o) => o.id))}>
          {closed.length ? "Expand all" : "Collapse all"}
        </button>
        <button
          onClick={() =>
            w.save(
              {
                templates: [
                  ...w.d.templates,
                  { ...g, ...stamp(), items: copy(xs), current: "" },
                ],
              },
              "Template saved",
            )
          }
        >
          Save template
        </button>
      </div>
      <p>
        {s.done}/{s.required.length} required ·{" "}
        {s.bonus.filter((x) => x.done).length}/{s.bonus.length} optional ·{" "}
        {s.left.length} remaining
      </p>
      {render()}
    </section>
  );
}
export function Lesson({ w }: { w: W }) {
  const g = w.d.goals.find((o) => o.id === w.draft!.id)!,
    xs = g.items,
    [draft, set] = useState(w.item!),
    x = xs.find((o) => o.id === draft.id),
    all = branch(xs);
  if (w.modal === "edit" || !x)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (
            w.update({
              ...g,
              items: x ? xs.map((o) => (o === x ? draft : o)) : [...xs, draft],
            })
          )
            w.show("");
        }}
      >
        <ItemFields xs={xs} x={draft} set={set} />
        <button className="primary">Save activity</button>
      </form>
    );
  const entries = w.d.entries.filter((o) => o.goal === g.id && o.item === x.id),
    i = all.indexOf(x),
    p = xs.find((o) => o.id === x.parent);
  return (
    <>
      <small>
        {g.title} / {xs.find((o) => o.id === p?.parent)?.title} {p?.title}
      </small>
      <h2>{x.title}</h2>
      {g.difficulty} · {x.minutes || "Unknown"} min estimated ·{" "}
      {Math.round(
        entries
          .filter((o) => o.kind === "Session")
          .reduce((n, o) => n + o.minutes, 0),
      )}{" "}
      min studied
      <p>
        {x.description} {x.objectives}
      </p>
      {x.completedAt}{" "}
      <div className="flex">
        <button onClick={() => w.focus(g, x)}>Start focus</button>
        {!xs.some((o) => o.parent === x.id) && (
          <button onClick={() => w.toggle(g, x)}>
            {x.done ? "Reopen" : "Complete"}
          </button>
        )}
        <button
          aria-pressed={x.review}
          onClick={() =>
            w.update({
              ...g,
              items: xs.map((o) => (o === x ? { ...o, review: !o.review } : o)),
            })
          }
        >
          Review
        </button>
        {(x.url || g.url) && (
          <a target="_blank" rel="noreferrer" href={x.url || g.url}>
            Start learning ↗
          </a>
        )}
        {(["Notes", "Resources"] as const).map((k) => (
          <button
            key={k}
            onClick={() => w.add(recordOf(k, x.title, g.id, x.id))}
          >
            + {k}
          </button>
        ))}
      </div>
      {entries.map((e) => (
        <p key={e.id}>
          {e.title} · {e.text} {e.url && <a href={e.url}>Open</a>}
        </p>
      ))}
      {[-1, 1].map(
        (n) =>
          all[i + n] && (
            <button key={n} onClick={() => w.open(g, all[i + n])}>
              {n < 0 ? "Previous" : "Next"}
            </button>
          ),
      )}
    </>
  );
}
