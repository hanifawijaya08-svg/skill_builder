import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { expect, it } from "vitest";

it("migration runs twice on real Postgres; anon sees nothing and cannot write", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  const sql = readFileSync("supabase/migrations/0001_init.sql", "utf8");
  await db.exec(sql);
  await db.exec(sql);
  // Mimic Supabase's default grants, so that only RLS stands between anon and the rows.
  await db.exec("grant select, insert on all tables in schema public to anon;");
  await db.exec("insert into skill_projects (display_name, slug, description, category) values ('A','a','d','other')");
  await expect(db.exec("insert into skill_projects (display_name, slug, description, category) values ('B','a','d','other')")).rejects.toMatchObject({ code: "23505" });
  await db.exec("set role anon");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(0);
  await expect(db.exec("insert into skill_projects (display_name, slug, description, category) values ('C','c','d','other')")).rejects.toThrow(/row-level security/);
  await db.exec("reset role; set role service_role");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(1);
}, 60_000);
