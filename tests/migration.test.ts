import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { expect, it } from "vitest";

it("migrations 0001 + 0002 + 0003 + 0004 run twice on real Postgres; anon sees nothing and cannot write", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  const m1 = readFileSync("supabase/migrations/0001_init.sql", "utf8");
  const m2 = readFileSync("supabase/migrations/0002_m2_snapshots.sql", "utf8");
  const m3 = readFileSync("supabase/migrations/0003_m4_ai.sql", "utf8");
  const m4 = readFileSync("supabase/migrations/0004_m4_ai_keys.sql", "utf8");
  for (const pass of [1, 2]) {
    void pass;
    await db.exec(m1);
    await db.exec(m2);
    await db.exec(m3);
    await db.exec(m4);
  }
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
  await db.exec("insert into ai_provider_settings (id, active_provider, model) values ('default', 'groq', 'llama-3.3-70b-versatile')");
  await db.query(
    "insert into ai_proposals (project_id, mode, provider, model, prompt, variants, status) values ($1, 'generate', 'groq', 'llama-3.3-70b-versatile', 'Dark UI', '[]'::jsonb, 'pending')",
    [proj.id],
  );
  await db.exec("insert into ai_provider_keys (provider, encrypted_key, key_hint) values ('gemini', 'v1:a:b:c', 'AIza••••7890')");

  await db.exec("set role anon");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(0);
  expect((await db.query("select * from skill_snapshots")).rows).toHaveLength(0);
  expect((await db.query("select * from ai_provider_settings")).rows).toHaveLength(0);
  expect((await db.query("select * from ai_proposals")).rows).toHaveLength(0);
  expect((await db.query("select * from ai_provider_keys")).rows).toHaveLength(0);
  await expect(db.exec("insert into skill_projects (display_name, slug, description, category) values ('C','c','d','other')")).rejects.toThrow(/row-level security/);
  await expect(
    db.query(
      "insert into skill_snapshots (project_id, revision, version, label, source, config, files) values ($1, 2, '1.0.0', 'Anon', 'manual', '{}'::jsonb, '[]'::jsonb)",
      [proj.id],
    ),
  ).rejects.toThrow(/row-level security/);
  await expect(
    db.query(
      "insert into ai_proposals (project_id, mode, provider, model, prompt, variants, status) values ($1, 'generate', 'builtin', 'heuristic-v1', 'Anon', '[]'::jsonb, 'pending')",
      [proj.id],
    ),
  ).rejects.toThrow(/row-level security/);
  await expect(
    db.exec("insert into ai_provider_keys (provider, encrypted_key, key_hint) values ('openai', 'v1:x:y:z', 'sk-••••1234')"),
  ).rejects.toThrow(/row-level security/);

  await db.exec("reset role; set role service_role");
  expect((await db.query("select * from skill_projects")).rows).toHaveLength(1);
  expect((await db.query("select * from skill_snapshots")).rows).toHaveLength(1);
  expect((await db.query("select * from ai_provider_settings")).rows).toHaveLength(1);
  expect((await db.query("select * from ai_proposals")).rows).toHaveLength(1);
  expect((await db.query("select * from ai_provider_keys")).rows).toHaveLength(1);
}, 60_000);
