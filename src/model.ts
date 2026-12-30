import { z } from "zod";
import { tasks, practice, phases } from "./data.ts";
import { decode } from "./profile.ts";
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  Date.now().toString(36) + Math.random().toString(36).slice(2);
const s = z.string(),
  n = z.number().nonnegative(),
  b = z.boolean(),
  date = z.union([z.iso.date(), z.literal("")]),
  url = z.union([z.url({ protocol: /^https?$/ }), z.literal("")]);
const base = { id: s.min(1), createdAt: n, updatedAt: n };
export function stamp(id: string = uid()) {
  return { id, createdAt: Date.now(), updatedAt: Date.now() };
}
export const kinds = [
  "Course",
  "Module",
  "Chapter",
  "Lesson",
  "Project",
  "Exercise",
  "Quiz",
  "Assessment",
  "Milestone",
] as const;
const item = z.object({
  ...base,
  title: s.trim().min(1),
  kind: z.enum(kinds),
  parent: s,
  minutes: n,
  url,
  description: s,
  objectives: s,
  optional: b,
  review: b,
  star: b,
  skip: b,
  done: b,
  completedAt: date,
  ambiguous: b,
});
export type Item = z.infer<typeof item>;
export function activity(
  title: string,
  kind: Item["kind"] = "Lesson",
  parent = "",
): Item {
  return {
    ...stamp(),
    title,
    kind,
    parent,
    minutes: 0,
    url: "",
    description: "",
    objectives: "",
    optional: false,
    review: false,
    star: false,
    skip: false,
    done: false,
    completedAt: "",
    ambiguous: false,
  };
}
export const rank = (x: Item) =>
  x.kind === "Course" ? 0 : ["Chapter", "Module"].includes(x.kind) ? 1 : 2;
export const tree = z
  .array(item)
  .max(5000)
  .refine((xs) => {
    const m = new Map(xs.map((x) => [x.id, x]));
    return (
      m.size === xs.length &&
      xs.every(
        (x) =>
          !x.parent || (m.has(x.parent) && rank(m.get(x.parent)!) < rank(x)),
      )
    );
  }, "Invalid hierarchy or duplicate IDs");
const positive = z.number().int().positive().max(10080);
const prefs = z.object({
  daily: positive.max(1440),
  weekly: positive,
  days: s.regex(/^[0-6]+$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
const goal = prefs
  .extend({
    ...base,
    id: s.regex(/^[a-zA-Z0-9_-]+$/),
    title: s.trim().min(1),
    provider: s.trim().min(1),
    type: s,
    url,
    description: s,
    category: s,
    difficulty: s,
    priority: s,
    motivation: s,
    color: s.regex(/^#[a-fA-F0-9]{6}$/),
    hours: n,
    start: z.iso.date(),
    target: date,
    items: tree,
    status: z.enum(["Active", "Paused", "Planned", "Archived"]),
    current: s,
    skills: s,
    objectives: s,
    stage: s,
    phase: s,
    auto: b,
  })
  .refine((g) => !g.target || g.start <= g.target);
export type Goal = z.infer<typeof goal>;
const entry = z.object({
  ...base,
  kind: z.enum([
    "Notes",
    "Resources",
    "Certificates",
    "Saved for Later",
    "Study Planner",
    "Session",
    "Activity",
  ]),
  title: s.trim().min(1),
  goal: s,
  item: s,
  date,
  time: s,
  minutes: n,
  text: s,
  url,
  tags: s,
  provider: s,
  category: s,
  priority: s,
  cost: s,
  expires: date,
  credential: s,
  pinned: b,
  favorite: b,
  archived: b,
  done: b,
  rating: n,
  draft: goal.optional(),
});
export type Entry = z.infer<typeof entry>;
export const recordOf = (
  kind: Entry["kind"],
  title: string,
  goal = "",
  item = "",
): Entry => ({
  ...stamp(),
  kind,
  title,
  goal,
  item,
  date: "",
  time: "",
  minutes: 0,
  text: "",
  url: "",
  tags: "",
  provider: "",
  category: "",
  priority: "Medium",
  cost: "Free",
  expires: "",
  credential: "",
  pinned: false,
  favorite: false,
  archived: false,
  done: false,
  rating: 0,
});
const schema = z.object({
  version: z.literal(2),
  goals: z.array(goal),
  templates: z.array(goal),
  entries: z.array(entry),
  primary: s,
  read: z.array(s),
  hidden: z.array(s),
  settings: prefs.extend({
    name: s,
    preferred: s,
    specialization: s,
    objective: s,
    zone: s.refine((v) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: v });
        return true;
      } catch {
        return false;
      }
    }),
    theme: z.enum(["System", "Light", "Dark"]),
    compact: b,
    reduced: b,
    focus: positive,
    rest: positive,
    wait: n,
    muted: z.array(s),
  }),
  timer: z
    .object({
      id: s,
      goal: s,
      item: s,
      start: n,
      elapsed: n,
      length: positive,
      until: n,
      note: s,
      pomodoro: b,
    })
    .nullable(),
});
export type Data = z.infer<typeof schema>;
export function validate(v: unknown) {
  const d = schema.parse(v);
  const ids = [...d.goals, ...d.templates, ...d.entries].map((x) => x.id);
  if (
    new Set(ids).size !== ids.length ||
    (d.timer && (!d.timer.id || ids.includes(d.timer.id))) ||
    (d.primary && !d.goals.some((g) => g.id === d.primary))
  )
    throw Error("Duplicate ID or missing goal");
  return d;
}
export function today(
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  t = Date.now(),
) {
  return new Date(t).toLocaleDateString("sv-SE", { timeZone: zone });
}
export function blank(): Data {
  return {
    version: 2,
    primary: "",
    goals: [],
    templates: [],
    entries: [],
    timer: null,
    read: [],
    hidden: [],
    settings: {
      daily: 45,
      weekly: 225,
      days: "12345",
      time: "18:00",
      name: "",
      preferred: "",
      specialization: "",
      objective: "",
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      theme: "System",
      compact: false,
      reduced: false,
      focus: 25,
      rest: 5,
      wait: 48,
      muted: [],
    },
  };
}
export function fresh(p: Data["settings"]): Goal {
  return {
    ...stamp(),
    title: "",
    provider: "",
    type: "Certification",
    url: "",
    description: "",
    category: "Data Science",
    difficulty: "Beginner",
    priority: "Medium",
    motivation: "",
    color: "#176448",
    hours: 0,
    start: today(p.zone),
    target: "",
    items: [],
    status: "Active",
    current: "",
    skills: "",
    objectives: "",
    stage: "",
    phase: "",
    auto: false,
    daily: p.daily,
    weekly: p.weekly,
    days: p.days,
    time: p.time,
  };
}
export function template(p: Data["settings"]) {
  return {
    ...fresh(p),
    title: phases[0][1],
    provider: "DataCamp",
    type: "Career Track",
    url: "https://www.datacamp.com/tracks/associate-data-scientist-in-python",
    phase: "Data Science Foundations",
    description:
      "23 courses and optional practice from your original Studytrail plan.",
    objectives: "Explore, clean and model data in Python",
    items: [
      ...tasks.filter((t) => !t.p).map((t) => activity(t.name, "Course")),
      ...practice.map((t) => ({
        ...activity(t, t.startsWith("Assessment") ? "Assessment" : "Project"),
        optional: true,
      })),
    ],
  };
}
export function copy(xs: Item[], keep = false) {
  const ids = new Map(xs.map((x) => [x.id, uid()]));
  return xs.map((x) => ({
    ...x,
    ...stamp(ids.get(x.id)),
    parent: ids.get(x.parent) || "",
    ...(!keep && {
      done: false,
      completedAt: "",
      skip: false,
      star: false,
      review: false,
    }),
  }));
}
export function migrate(v: unknown) {
  const a = decode(v),
    d = blank(),
    g = template(d.settings),
    [done, later, bonus, notes, week] = a.progress;
  g.id = "legacy-python";
  d.goals.push(g);
  d.primary = g.id;
  const plan = {
    ...fresh(d.settings),
    id: "legacy-plan",
    title: "Data Science & AI",
    provider: "Personal",
    type: "Learning Path",
  };
  d.goals.push(plan);
  function restore(x: Item, i: number, opt = false) {
    x.id = (opt ? "bonus" : "task") + i;
    x.done = !!(opt ? bonus : done)[i];
    x.completedAt =
      Object.keys(a.days).find((k) =>
        a.days[k].includes((opt ? "2-" : "0-") + i),
      ) || "";
    if (!opt) {
      x.title = a.titles[i]?.trim() || x.title;
      if (notes[i])
        d.entries.push({
          ...recordOf("Notes", x.title, i < 23 ? g.id : plan.id, x.id),
          id: "note" + i,
          text: notes[i],
        });
    }
    return x;
  }
  g.items.forEach((x, i) => restore(x, i < 23 ? i : i - 23, i >= 23));
  phases.slice(1).forEach(([, name], j) => {
    const c = activity(name, "Course");
    c.id = "phase" + j;
    plan.items.push(c);
    tasks.forEach((t, i) => {
      if (t.p === j + 1)
        plan.items.push(
          restore(
            activity(
              t.name,
              t.name.startsWith("Project") ? "Project" : "Lesson",
              c.id,
            ),
            i,
          ),
        );
    });
  });
  a.custom.forEach((t, i) =>
    plan.items.push(restore(activity(t), i + tasks.length)),
  );
  later.forEach(([title, url, createdAt], i) =>
    d.entries.push({
      ...recordOf("Saved for Later", title),
      id: "later" + i,
      url,
      createdAt,
    }),
  );
  a.certs.forEach((c, i) =>
    d.entries.push({
      ...recordOf("Certificates", c.name),
      provider: c.issuer,
      date: c.date,
      url: c.url,
      id: "cert" + i,
    }),
  );
  for (const [k, val] of Object.entries(week))
    if (val)
      d.entries.push({
        ...recordOf("Activity", "Weekly check-in " + k),
        id: "week" + k,
        date:
          Object.keys(a.days).find((t) => a.days[t].includes("4-" + k)) || "",
      });
  return validate(d);
}
export function backup(raw: string) {
  const v = JSON.parse(raw);
  return v?.version !== undefined ? validate(v) : migrate(v);
}
export const key = "studytrail:v2";
export function load(store: Storage) {
  const raw = store.getItem(key);
  if (raw !== null) return validate(JSON.parse(raw));
  const old =
    store.getItem("studytrail-guest-v2") ?? store.getItem("trailAssociate27");
  const legacy = old === null ? [{}, [], {}] : JSON.parse(old);
  decode(legacy);
  if (old !== null) store.setItem(key + ":original", old);
  const d = migrate(legacy);
  if (store.getItem("studyTheme") === "dark") d.settings.theme = "Dark";
  store.setItem(key, JSON.stringify(d));
  return d;
}
export interface WorkspaceRepository {
  read(): Data;
  write(data: Data): void;
}
export function localRepository(store: Storage): WorkspaceRepository {
  let snapshot: string | null = null;
  return {
    read() {
      const data = load(store);
      snapshot = store.getItem(key);
      return data;
    },
    write(data) {
      if (snapshot === null || store.getItem(key) !== snapshot)
        throw Error("Workspace changed");
      const raw = JSON.stringify(data);
      store.setItem(key, raw);
      snapshot = raw;
    },
  };
}
export function merge(a: Data, b: Data) {
  const ids = new Set(
    [...a.goals, ...a.templates, ...a.entries].map((x) => x.id),
  );
  if (a.timer) ids.add(a.timer.id);
  const newer = (x: { id: string }) => !ids.has(x.id);
  return validate({
    ...a,
    goals: a.goals.concat(b.goals.filter(newer)),
    templates: a.templates.concat(b.templates.filter(newer)),
    entries: a.entries.concat(b.entries.filter(newer)),
  });
}
