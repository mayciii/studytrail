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
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { decode, track, day } from "./src/profile.ts";
test("activity and backups", () => {
  const p = decode([{}, [], {}]);
  const v = track(p, [{ 0: true }, [], {}, {}, {}]);
  assert.equal(v.days[day()].length, 1);
  assert.deepEqual(decode(JSON.parse(JSON.stringify(v))), v);
  assert.equal(track(v, p.progress).days[day()].length, 0);
});
test("row isolation and stale revisions", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');`);
    await db.exec(readFileSync("setup.sql", "utf8"));
    await db.exec(
      "set role authenticated; set app.uid='00000000-0000-0000-0000-000000000001'; insert into studytrail_profiles(user_id,payload) values ('00000000-0000-0000-0000-000000000001','{}')",
    );
    const update =
      "update studytrail_profiles set revision=2 where revision=1 returning revision";
    assert.equal((await db.query(update)).rows.length, 1);
    assert.equal((await db.query(update)).rows.length, 0);
    await db.exec("set app.uid='00000000-0000-0000-0000-000000000002'");
    assert.equal(
      (await db.query("select * from studytrail_profiles")).rows.length,
      0,
    );
    assert.equal(
      (
        await db.query(
          "update studytrail_profiles set revision=3 returning revision",
        )
      ).rows.length,
      0,
    );
    await assert.rejects(db.exec("update auth.users set id=null"));
    await db.exec("reset role;set role anon");
    await assert.rejects(db.query("select * from studytrail_profiles"));
  } finally {
    await db.close();
  }
});
