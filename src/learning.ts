import Papa from "papaparse";
import {
  activity,
  copy,
  kinds,
  tree,
  recordOf,
  type Goal,
  type Item,
} from "./model.ts";
const duration = (s: string) =>
  Math.round(
    [
      ...s.matchAll(
        /(\d+(?:\.\d+)?)\s*(h(?:ours?|rs?)?|m(?:in(?:ute)?s?)?)\b/gi,
      ),
    ].reduce(
      (n, m) =>
        n + Number(m[1]) * (m[2].toLowerCase().startsWith("h") ? 60 : 1),
      0,
    ),
  );
export function parseText(raw: string) {
  let course = "",
    module = "";
  return raw
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .map((line) => {
      const link = line.match(/https?:\/\/[^\s)]+/i)?.[0] || "";
      const clean = line.replace(link, "").trim(),
        prefix = /^(?:[-*•]+|\d+[.)])\s*/;
      const m = clean
        .replace(prefix, "")
        .match(
          /^(course|module|chapter|lesson|project|exercise|quiz|assessment|milestone)\b\s*\d*\s*[:.-]?\s*(.+)/i,
        );
      const kind =
        kinds.find((k) => k.toLowerCase() === m?.[1].toLowerCase()) || "Lesson";
      const x = activity(m?.[2] || clean.replace(prefix, "") || line, kind);
      if (kind === "Course") {
        course = x.id;
        module = "";
      } else if (kind === "Chapter" || kind === "Module") {
        x.parent = course;
        module = x.id;
      } else x.parent = kind === "Project" ? course : module || course;
      return {
        ...x,
        url: link,
        minutes: duration(clean),
        ambiguous: !m && !prefix.test(clean),
      };
    });
}
export const sample =
  "course,module,lesson,type,duration,url,description,optional\nStatistics,Sampling,Random samples,Lesson,30,https://example.org,Practice,false";
export function importItems(raw: string, mode: string) {
  if (mode === "JSON") {
    const v = JSON.parse(raw);
    return copy(tree.parse(v.items ?? v));
  }
  if (mode !== "CSV") return parseText(raw);
  const p = Papa.parse<Record<string, string>>(raw, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (x) => x.trim().toLowerCase(),
  });
  if (p.errors.length || !p.data.length) throw Error("Invalid CSV rows");
  const xs: Item[] = [];
  function group(title: string, kind: Item["kind"], parent = "") {
    let x = xs.find(
      (x) => x.title === title && x.kind === kind && x.parent === parent,
    );
    if (!x) {
      x = activity(title, kind, parent);
      xs.push(x);
    }
    return x;
  }
  p.data.forEach((r, i) => {
    const c = r.course ? group(r.course, "Course").id : "",
      m = r.module ? group(r.module, "Module", c).id : c;
    const k = kinds.find(
      (k) => k.toLowerCase() === (r.type || "lesson").trim().toLowerCase(),
    );
    const min = Number(r.duration || 0) || duration(r.duration || "");
    if (
      !k ||
      (r.duration && !min && r.duration !== "0") ||
      !/^(true|false|0|1|yes|no)?$/i.test(r.optional || "")
    )
      throw Error("Invalid CSV row " + (i + 2));
    const x = r.lesson ? activity(r.lesson, k, m) : xs.find((x) => x.id === m);
    if (!x) throw Error("Missing title on row " + (i + 2));
    if (r.lesson) xs.push(x);
    Object.assign(x, {
      minutes: min,
      url: r.url || "",
      description: r.description || "",
      optional: /^(true|yes|1)$/i.test(r.optional || ""),
    });
  });
  return tree.parse(xs);
}
export function branch(xs: Item[], id = ""): Item[] {
  const children = new Map<string, Item[]>();
  for (const x of xs) {
    const list = children.get(x.parent) ?? [];
    list.push(x);
    children.set(x.parent, list);
  }
  function walk(k: string): Item[] {
    return (children.get(k) ?? []).flatMap((x) => [x, ...walk(x.id)]);
  }
  return walk(id);
}
export function stats(g: Goal, id = "") {
  const xs = g.items,
    parents = new Set(xs.map((x) => x.parent)),
    by = new Map(xs.map((x) => [x.id, x]));
  function opt(x: Item): boolean {
    return x.optional || (!!x.parent && opt(by.get(x.parent)!));
  }
  const leaves = (id ? [by.get(id)!, ...branch(xs, id)] : branch(xs)).filter(
      (x) => !parents.has(x.id),
    ),
    required = leaves.filter((x) => !opt(x)),
    bonus = leaves.filter(opt),
    left = required.filter((x) => !x.done),
    done = required.length - left.length;
  const known = left.reduce((n, x) => n + x.minutes, 0),
    unknown = left.filter((x) => !x.minutes).length;
  return {
    leaves,
    required,
    bonus,
    left,
    done,
    known,
    unknown,
    pct: required.length ? Math.floor((100 * done) / required.length) : 0,
    current:
      left.find((x) => x.id === g.current && !x.skip) ??
      left.find((x) => !x.skip) ??
      left[0],
  };
}
export const shift = (d: string, i: number) =>
  new Date(Date.parse(d) + i * 86400000).toISOString().slice(0, 10);
export const diff = (a: string, b: string) =>
  Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export function streak(days: string[], now: string) {
  const dates = [...new Set(days.filter((x) => x && x <= now))].sort();
  let run = 0,
    best = 0;
  dates.forEach((d, i) => {
    run = i && diff(d, dates[i - 1]) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return { best, current: diff(now, dates.at(-1) || "") <= 1 ? run : 0 };
}
export function schedule(g: Goal, now: string) {
  const { left, unknown, known } = stats(g),
    start = g.start > now ? g.start : now;
  let date = start,
    used = 0,
    week = 0,
    total = 0;
  const plans = [];
  const weekday = () => new Date(date).getUTCDay();
  function advance() {
    date = shift(date, 1);
    used = 0;
    if (weekday() === 1) week = 0;
  }
  for (const x of left) {
    let remain = x.minutes || g.daily;
    while (remain > 0) {
      if (plans.length >= 5000 || diff(date, start) > 36500)
        throw Error("Plan too long. Increase availability.");
      if (
        !g.days.includes(String(weekday())) ||
        used >= g.daily ||
        week >= g.weekly
      ) {
        advance();
        continue;
      }
      const minutes = Math.min(g.daily - used, g.weekly - week, remain);
      const time =
        (Number(g.time.slice(0, 2)) * 60 + Number(g.time.slice(3)) + used) %
        1440;
      plans.push({
        ...recordOf("Study Planner", x.title, g.id, x.id),
        date,
        time:
          String(Math.floor(time / 60)).padStart(2, "0") +
          ":" +
          String(time % 60).padStart(2, "0"),
        minutes,
        text: x.minutes ? "" : "Estimated from daily availability",
      });
      used += minutes;
      week += minutes;
      remain -= minutes;
      total += minutes;
    }
  }
  let available = 0;
  week = 0;
  if (g.target)
    for (
      date = start;
      date <= g.target && diff(date, start) < 36500;
      advance()
    ) {
      if (g.days.includes(String(weekday()))) {
        const slot = Math.min(g.daily, g.weekly - week);
        available += slot;
        week += slot;
      }
    }
  return {
    plans,
    finish: plans.at(-1)?.date,
    available,
    total,
    unknown,
    known,
  };
}
export function elapsed(
  t: { elapsed: number; start: number; length: number },
  now = Date.now(),
) {
  return Math.min(
    t.length * 60000,
    t.elapsed + (t.start ? Math.max(0, now - t.start) : 0),
  );
}
export function download(name: string, data: unknown) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)]),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
