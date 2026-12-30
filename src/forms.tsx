import { useState, type ReactNode } from "react";
import {
  type Goal,
  type Data,
  type Item,
  kinds,
  activity,
  tree,
  rank,
  copy,
  template,
} from "./model";
import { importItems, sample, download, schedule, stats } from "./learning";
export function Field<T extends object>({
  obj,
  set,
  name,
  label,
  type = "",
  options = "",
  required = false,
}: {
  obj: T;
  set: (v: T) => void;
  name: keyof T;
  label: string;
  type?: string;
  options?: string;
  required?: boolean;
}) {
  const v = obj[name],
    id = String(name);
  const props = {
    value: String(v),
    required,
    onChange: (e: { target: { value: string } }) =>
      set({
        ...obj,
        [name]: typeof v === "number" ? Number(e.target.value) : e.target.value,
      }),
  };
  return (
    <label>
      {typeof v === "boolean" ? (
        <>
          <input
            type="checkbox"
            checked={!!v}
            onChange={() => set({ ...obj, [name]: !v })}
          />
          {label}
        </>
      ) : (
        <>
          {label}
          {required ? " *" : ""}
          {type === "area" ? (
            <textarea {...props} />
          ) : options && !type ? (
            <select {...props}>
              {options.split("|").map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : (
            <>
              <input
                {...props}
                type={type || (typeof v === "number" ? "number" : "text")}
                min={["daily", "weekly", "focus", "rest"].includes(id) ? 1 : 0}
                step="any"
                list={options ? id : undefined}
              />
              {options && (
                <datalist id={id}>
                  {options.split("|").map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </datalist>
              )}
            </>
          )}
        </>
      )}
    </label>
  );
}
export function fields<T extends object>(obj: T, set: (v: T) => void) {
  return (
    name: keyof T,
    label: string,
    type = "",
    options = "",
    required = false,
  ) => <Field {...{ obj, set, name, label, type, options, required }} />;
}
export function Select({
  label,
  value,
  set,
  options,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  options: string[];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {[...new Set(options)].map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
export function Days({
  value,
  set,
}: {
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div>
      Study days · leave rest days off
      <div className="flex">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => (
          <button
            type="button"
            key={d}
            aria-pressed={value.includes(String(i))}
            onClick={() =>
              set(
                value.includes(String(i))
                  ? value.length > 1
                    ? value.replace(String(i), "")
                    : value
                  : value + i,
              )
            }
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
export function ItemFields({
  xs,
  x,
  set,
}: {
  xs: Item[];
  x: Item;
  set: (x: Item) => void;
}) {
  const f = fields(x, set);
  return (
    <div className="grid">
      {f("title", "Title", "", "", true)}
      <label>
        Type
        <Select
          label="Type"
          value={x.kind}
          options={[...kinds]}
          set={(kind) => set({ ...x, kind: kind as Item["kind"], parent: "" })}
        />
      </label>
      <label>
        Parent
        <select
          value={x.parent}
          onChange={(e) => set({ ...x, parent: e.target.value })}
        >
          <option value="">Top level</option>
          {xs
            .filter((o) => rank(o) < rank(x) && o.id !== x.id)
            .map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
        </select>
      </label>
      {f("minutes", "Minutes · 0 unknown")}
      {f("url", "Learning URL", "url")}
      {f("description", "Description", "area")}
      {f("objectives", "Objectives", "area")}
      {f("optional", "Optional")}
    </div>
  );
}
export function Wizard({
  initial,
  d,
  save,
  close,
  editing = false,
}: {
  initial: Goal;
  d: Data;
  save: (g: Goal, mode: string) => void;
  close: () => void;
  editing?: boolean;
}) {
  const [g, set] = useState(initial),
    [step, page] = useState(0),
    [mode, choose] = useState(!d.primary ? "Primary" : "Planned"),
    [raw, input] = useState(""),
    [method, methodSet] = useState("Manual"),
    [error, warn] = useState(""),
    [edit, open] = useState(""),
    f = fields(g, set);
  const templates = [template(d.settings), ...d.templates];
  function parse(text: string, m = method) {
    try {
      const items = importItems(text, m);
      if (!items.length) throw Error("No activities");
      set({ ...g, items });
      warn("");
    } catch {
      warn("Check the file, titles, hierarchy, duration and HTTP links.");
    }
  }
  function review() {
    try {
      const s = schedule(g, g.start);
      return (
        <>
          <h2>
            {g.title} · {g.provider}
          </h2>
          {g.category} · {g.priority} · {g.hours || "Unspecified"} hours
          <p>
            {g.items.filter((x) => x.kind === "Course").length} courses ·{" "}
            {g.items.filter((x) => x.kind === "Lesson").length} lessons ·{" "}
            {stats(g).required.length} required activities
          </p>
          {g.start} → {g.target || "Open"} · {g.daily} min/day at {g.time} ·{" "}
          {g.weekly} min/week
          <p>
            Estimated finish {s.finish || "—"} · {s.total} min ({s.unknown} use
            daily estimates)
            {g.target &&
              " · " +
                s.available +
                " min available · " +
                Math.max(0, s.total - s.available) +
                " min short"}
          </p>
          {!editing && (
            <Select
              label="Goal placement"
              value={mode}
              set={choose}
              options={["Primary", "Planned", "Active", "Save for Later"]}
            />
          )}
        </>
      );
    } catch {
      return "Reduce workload or increase availability.";
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        try {
          if (
            !g.title.trim() ||
            !g.provider.trim() ||
            (g.url && !/^https?:\/\//i.test(g.url))
          )
            throw Error(
              "Enter name, provider and a valid HTTP or HTTPS link if supplied.",
            );
          if (step === 1) tree.parse(g.items);
          if (step >= 2) {
            if (
              !g.start ||
              (g.target && g.target < g.start) ||
              !g.daily ||
              !g.weekly
            )
              throw Error("Check dates and availability");
            schedule(g, g.start);
          }
          warn("");
          if (step === 3) save(g, mode);
          else page(step + 1);
        } catch (e) {
          warn(e instanceof Error ? e.message.slice(0, 240) : "Invalid fields");
        }
      }}
    >
      <div className="flex">
        <h2>{editing ? "Edit" : "New"} goal</h2>
        <button type="button" onClick={close}>
          Cancel
        </button>
      </div>
      <p>
        {step + 1} / 4 ·{" "}
        {["Goal information", "Roadmap", "Study preferences", "Review"][step]}
      </p>
      {!step && (
        <div className="grid">
          {f("title", "Goal name", "", "", true)}
          {f(
            "type",
            "Goal type",
            "",
            "Certification|Career Track|Individual Course|Learning Path|Technical Skill|Personal Project|Custom Goal",
          )}
          {f(
            "provider",
            "Platform",
            "text",
            "DataCamp|Coursera|Udemy|Microsoft Learn|Google|Amazon Web Services|IBM|Cisco|Kaggle|freeCodeCamp|LinkedIn Learning|edX|Oracle|Other",
            true,
          )}
          {f("url", "Official URL", "url")}
          {f(
            "category",
            "Category",
            "text",
            "Data Analytics|Data Science|Artificial Intelligence|Machine Learning|Generative AI|Business Intelligence|Programming|Database Management|Cloud Computing|Web Development|Cybersecurity|Other",
          )}
          {f("difficulty", "Difficulty", "", "Beginner|Intermediate|Advanced")}
          {f("priority", "Priority", "", "Low|Medium|High")}
          {f("hours", "Estimated hours")}
          {f("description", "Description", "area")}
          {f("motivation", "Personal motivation", "area")}
          {f("objectives", "Objectives", "area")}
          {f("skills", "Skills")}
          {f("color", "Cover color", "color")}
          {f(
            "phase",
            "Long-term plan",
            "text",
            "Data Science Foundations|Business Analytics|Machine Learning|Artificial Intelligence|Generative AI|Deployment & Portfolio",
          )}
        </div>
      )}
      {step === 1 && (
        <>
          <Select
            label="Source"
            value={method}
            set={methodSet}
            options={["Manual", "Template", "Paste", "CSV", "JSON"]}
          />
          {templates
            .filter((t) => method === "Template" || (g.url && g.url === t.url))
            .map((t, i) => (
              <button
                type="button"
                key={i}
                onClick={() =>
                  set({
                    ...g,
                    items: copy(t.items),
                    objectives: g.objectives || t.objectives,
                  })
                }
              >
                Use local template · {t.title}
              </button>
            ))}
          {method === "Paste" && (
            <>
              <textarea
                aria-label="Curriculum"
                placeholder="Course 1: Python"
                value={raw}
                onChange={(e) => input(e.target.value)}
              />
              <button type="button" onClick={() => parse(raw)}>
                Preview
              </button>
            </>
          )}
          {["CSV", "JSON"].includes(method) && (
            <input
              type="file"
              aria-label="Import curriculum"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) parse(await file.text());
              }}
            />
          )}
          {method === "CSV" && (
            <button
              type="button"
              onClick={() => download("sample.csv", sample)}
            >
              Sample CSV
            </button>
          )}
          <p>
            Preview · {g.items.length} items. Import replaces this draft
            curriculum.
          </p>
          {g.items.map((x) => (
            <div key={x.id}>
              <button
                type="button"
                onClick={() => open(edit === x.id ? "" : x.id)}
              >
                {x.ambiguous ? "Check line · " : ""}
                {x.kind} / {x.title}{" "}
                {x.parent &&
                  " · in " + g.items.find((o) => o.id === x.parent)?.title}{" "}
                {x.minutes > 0 && " · " + x.minutes + " min"}
              </button>
              {edit === x.id && (
                <>
                  <ItemFields
                    xs={g.items}
                    x={x}
                    set={(v) =>
                      set({
                        ...g,
                        items: g.items.map((o) => (o === x ? v : o)),
                      })
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      set({
                        ...g,
                        items: g.items
                          .filter((o) => o !== x)
                          .map((o) =>
                            o.parent === x.id ? { ...o, parent: "" } : o,
                          ),
                      })
                    }
                  >
                    Remove draft item
                  </button>
                </>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const x = activity("");
              open(x.id);
              set({ ...g, items: [...g.items, x] });
            }}
          >
            + Add activity
          </button>
        </>
      )}
      {step === 2 && (
        <>
          <div className="grid">
            {f("start", "Start", "date", "", true)}
            {f("target", "Deadline", "date")}
            {f("daily", "Daily minutes")}
            {f("weekly", "Weekly minutes")}
            {f("time", "Study time", "time", "", true)}
            {f("auto", "Generate schedule on save")}
          </div>
          <Days value={g.days} set={(days) => set({ ...g, days })} />
        </>
      )}
      {step === 3 && review()}
      <p role="alert">{error}</p>
      <div className="flex">
        {step > 0 && (
          <button type="button" onClick={() => page(step - 1)}>
            Back
          </button>
        )}
        <button className="primary">{step === 3 ? "Save goal" : "Next"}</button>
      </div>
    </form>
  );
}
