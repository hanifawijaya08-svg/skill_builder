import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { expect, it } from "vitest";

it("migrations 0001 + 0002 run twice on real Postgres; anon sees nothing and cannot write", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  const m1 = readFileSync("supabase/migrations/0001_init.sql", "utf8");
  const m2 = readFileSync("supabase/migrations/0002_m2_snapshots.sql", "utf8");
  await db.exec(m1);
  await db.exec(m2);
  await db.exec(m1);
  await db.exec(m2);
  // Mimic Supabase's default grants, so that only RLS stands between anon and the rows.
  await db.exec("grant select, insert on all tables in schema public to anon;");
  const { rows: [proj] } = await db.query<{ id: string }>(
    "insert into skill_projects (display_name, slug, description, category) values ('A','a','d','other') returning id",
  );
  await expect(db.exec("insert into skill_projects (display_name, slug, description, category) values ('B','a','d','other')")).rejects.toMatchObject({ code: "23505" });
  await db.query(
    "insert into skill_snapshots (project_id, revision, version, label, source, config, files) values ($1, 1, '1.0.0', 'Checkpoint 1', 'manual', '{}'::jsonb, '[]'::jsonb)",
    [proj.id],
  );
  await db.exec("set role anon");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(0);
  expect((await db.query("select * from skill_snapshots")).rows).toHaveLength(0);
  await expect(db.exec("insert into skill_projects (display_name, slug, description, category) values ('C','c','d','other')")).rejects.toThrow(/row-level security/);
  await expect(
    db.query(
      "insert into skill_snapshots (project_id, revision, version, label, source, config, files) values ($1, 2, '1.0.0', 'Anon', 'manual', '{}'::jsonb, '[]'::jsonb)",
      [proj.id],
    ),
  ).rejects.toThrow(/row-level security/);
  await db.exec("reset role; set role service_role");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(1);
  expect((await db.query("select * from skill_snapshots")).rows).toHaveLength(1);
}, 60_000);
