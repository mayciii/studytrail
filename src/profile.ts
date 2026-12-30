import { parse, type Progress } from "./storage.ts";
export type Profile = {
  progress: Progress;
  custom: string[];
  titles: Record<string, string>;
  certs: { name: string; issuer: string; date: string; url: string }[];
  days: Record<string, string[]>;
};
export function decode(x: any): Profile {
  if (Array.isArray(x)) x = { progress: x };
  const { progress, custom = [], titles = {}, certs = [], days = {} } = x;
  if (
    !Array.isArray(custom) ||
    !custom.every((v) => typeof v === "string") ||
    !Array.isArray(certs) ||
    !certs.every(
      (c) =>
        [c.name, c.issuer, c.date, c.url].every((v) => typeof v === "string") &&
        (!c.url || /^https?:\/\//i.test(c.url)),
    ) ||
    titles?.constructor !== Object ||
    days?.constructor !== Object ||
    !Object.values(titles).every((v) => typeof v === "string") ||
    !Object.values(days).every(
      (v) => Array.isArray(v) && v.every((i) => typeof i === "string"),
    )
  )
    throw Error();
  return {
    progress: parse(JSON.stringify(progress)),
    custom,
    titles,
    certs,
    days,
  };
}
export function day(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function track(profile: Profile, progress: Progress) {
  const days = { ...profile.days };
  for (const idx of [0, 2, 4] as const)
    for (const [id, value] of Object.entries({
      ...Object.fromEntries(
        Object.keys(profile.progress[idx]).map((k) => [k, false]),
      ),
      ...progress[idx],
    })) {
      const tag = idx + "-" + id;
      if (value !== !!profile.progress[idx][id]) {
        for (const k in days) days[k] = days[k].filter((t) => t !== tag);
        if (value) days[day()] = [...(days[day()] || []), tag];
      }
    }
  return { ...profile, progress, days };
}
