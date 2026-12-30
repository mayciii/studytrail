import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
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
