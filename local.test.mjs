import test from "node:test";
import { localRepository } from "./src/model.ts";
test("stale tabs and quota failures preserve stored progress", () => {
  const map = new Map(),
    store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };
  const a = localRepository(store),
    b = localRepository(store),
    first = a.read(),
    second = b.read();
  first.settings.name = "First";
  a.write(first);
  assert.throws(() => b.write(second));
  store.setItem = () => {
    throw Error("quota");
  };
  assert.throws(() => a.write(second));
  assert.equal(localRepository(store).read().settings.name, "First");
});
test("moving a lesson changes resume order and preserves progress", () => {
  const g = template(blank().settings);
  g.items = parseText(source);
  const [course, module, x, y, project] = g.items;
  x.done = true;
  g.items = [course, module, x, y, project];
  project.parent = module.id;
  g.items = [course, module, x, project, y];
  assert.equal(stats(g).current.id, project.id);
  assert.equal(stats(g).done, 1);
});
import assert from "node:assert/strict";
import {
  blank,
  activity,
  backup,
  load,
  migrate,
  validate,
  copy,
  template,
  merge,
} from "./src/model.ts";
import {
  schedule,
  stats,
  elapsed,
  diff,
  shift,
  streak,
  parseText,
  importItems,
  sample,
} from "./src/learning.ts";
const source =
  "Course 1: Python\nModule 1: Basics\n- Variables 30 min\n- Functions 1 hour\nProject: Demo";
test("leaf progress, optional and skipped", () => {
  const g = template(blank().settings);
  g.items = parseText(source);
  assert.equal(g.items[2].parent, g.items[1].id);
  g.items[2].done = true;
  g.items[3].skip = true;
  g.items[4].optional = true;
  assert.equal(stats(g).pct, 50);
  assert.equal(stats(g, g.items[0].id).pct, 50);
  g.items = [];
  assert.equal(stats(g).pct, 0);
});
test("importers and independent IDs", () => {
  const xs = importItems(sample, "CSV");
  assert.equal(xs[2].minutes, 30);
  assert.equal(importItems(JSON.stringify(xs), "JSON").length, 3);
  assert.throws(() => importItems(JSON.stringify([xs[0], xs[0]]), "JSON"));
  assert.throws(() =>
    importItems(
      sample.replace("https://example.org", "javascript:alert(1)"),
      "CSV",
    ),
  );
  assert.equal(parseText("Unclear")[0].ambiguous, true);
  const c = copy(xs);
  assert.notEqual(xs[0].id, c[0].id);
  assert.equal(c[1].parent, c[0].id);
});
test("availability and shortfall", () => {
  const g = {
    ...template(blank().settings),
    start: "2026-12-28",
    target: "2026-12-28",
    items: parseText(source).slice(0, 4),
  };
  const s = schedule(g, g.start);
  assert.equal(s.total, 90);
  assert.equal(s.available, 45);
  assert.equal(s.finish, "2026-12-29");
});
test("dates, streaks, timer", () => {
  assert.equal(diff(shift("2024-02-28", 2), "2024-02-28"), 2);
  assert.deepEqual(
    streak(["2024-02-29", "2024-03-01", "2024-03-01"], "2024-03-02"),
    { current: 2, best: 2 },
  );
  assert.equal(elapsed({ start: 0, length: 25, elapsed: 20 }, 3000), 20);
  assert.equal(elapsed({ start: 100, length: 1, elapsed: 0 }, 99999), 60000);
});
test("legacy preservation, idempotence, validation", () => {
  const raw = JSON.stringify([{ 0: true }, [], { 0: true }, { 0: "Hello" }]);
  const map = new Map([["trailAssociate27", raw]]),
    store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };
  const a = load(store);
  assert.equal(a.goals[0].items.length, 35);
  assert.equal(stats(a.goals[0]).done, 1);
  assert.equal(a.entries[0].text, "Hello");
  assert.equal(map.get("studytrail:v2:original"), raw);
  assert.deepEqual(load(store), a);
  assert.deepEqual(merge(a, a), a);
  assert.throws(() => backup('{"version":2}'));
  assert.throws(() => validate({ ...a, goals: [a.goals[0], a.goals[0]] }));
  a.goals[0].url = "javascript:alert(1)";
  assert.throws(() => validate(a));
});
