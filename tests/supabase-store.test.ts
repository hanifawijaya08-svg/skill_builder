import { expect, it } from "vitest";
import { DuplicateError } from "../lib/db/store";
import { supabaseStore } from "../lib/db/supabase";

// Checks the requests the adapter sends. It does not replace a run against a real Supabase project.
it("sends PostgREST requests with filters and maps unique violations", async () => {
  const seen: { method: string; url: string }[] = [];
  let status = 200;
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push({ method: init?.method ?? "GET", url: decodeURIComponent(String(input)) });
    return new Response(JSON.stringify(status === 200 ? [] : { code: "23505", message: "duplicate" }), { status, headers: { "content-type": "application/json" } });
  };
  const store = supabaseStore("https://example.supabase.co", "service-key", { global: { fetch } });
  await store.update("skill_projects", { id: "1", revision: 2 }, { revision: 3 });
  await store.upsert("instruction_files", { project_id: "1", path: "SKILL.md" }, ["project_id", "path"]);
  expect(seen[0]).toMatchObject({ method: "PATCH" });
  expect(seen[0].url).toContain("/rest/v1/skill_projects?id=eq.1&revision=eq.2");
  expect(seen[1]).toMatchObject({ method: "POST" });
  expect(seen[1].url).toContain("on_conflict=project_id,path");
  status = 409;
  await expect(store.upsert("skill_projects", { slug: "a" }, ["id"])).rejects.toBeInstanceOf(DuplicateError);
});
