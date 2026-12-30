import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "./src/storage.ts";
import { tasks, practice } from "./src/data.ts";
test("legacy backup", () =>
  assert.deepEqual(parse('[{"0":true},[],{}]'), [{ 0: true }, [], {}, {}, {}]));
test("current backup", () => {
  const data = [
    {},
    [["AI", "https://example.org", 1]],
    { 1: true },
    { 2: "notes" },
    { Monday: true },
  ];
  assert.deepEqual(parse(JSON.stringify(data)), data);
});
test("reject unsafe links", () =>
  assert.throws(() => parse('[{},[["course","javascript:void(0)",1]],{}]')));
test("roadmap", () =>
  assert.deepEqual(
    [tasks.length, tasks.filter((t) => !t.p).length, practice.length],
    [55, 23, 12],
  ));
import { decode, track, day } from "./src/profile.ts";
test("activity and backups", () => {
  const p = decode([{}, [], {}]);
  const v = track(p, [{ 0: true }, [], {}, {}, {}]);
  assert.equal(v.days[day()].length, 1);
  assert.deepEqual(decode(JSON.parse(JSON.stringify(v))), v);
  assert.equal(track(v, p.progress).days[day()].length, 0);
});
