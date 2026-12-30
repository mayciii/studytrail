type Flags = Record<string, boolean>;
type Saved = [string, string, number];
export type Progress = [Flags, Saved[], Flags, Record<string, string>, Flags];
export const key = "trailAssociate27";
export function parse(raw: string): Progress {
  const value = JSON.parse(raw);
  if (!Array.isArray(value)) throw Error();
  const [d, l, b, m = {}, w = {}] = value;
  const valid = (o: unknown, t: string) =>
    !!o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    Object.values(o).every((v) => typeof v === t);
  if (
    ![d, b, w].every((x) => valid(x, "boolean")) ||
    !valid(m, "string") ||
    !Array.isArray(l) ||
    !l.every(
      (x) =>
        Array.isArray(x) &&
        typeof x[0] === "string" &&
        typeof x[1] === "string" &&
        (!x[1] || /^https?:\/\//i.test(x[1])) &&
        Number.isFinite(x[2]),
    )
  )
    throw Error();
  return [d, l, b, m, w];
}
