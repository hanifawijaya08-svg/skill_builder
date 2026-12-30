import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, mkdirSync, openSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { strFromU8, unzipSync } from "fflate";

const PORT = "3101";
const BASE = `http://127.0.0.1:${PORT}`;
const RESULTS_DIR = "test-results";
const TABLES = [
  "skill_projects",
  "skill_configs",
  "design_dna",
  "design_dna_versions",
  "instruction_files",
  "validation_reports",
  "export_snapshots",
];
const EXPECTED_PATHS = [
  "SKILL.md",
  "references/design-system.md",
  "references/components.md",
  "references/accessibility.md",
];

const results = [];
let failed = false;

function record(name, ok, extra = "") {
  if (!ok) failed = true;
  const line = `${ok ? "PASS" : "FAIL"} ${name}${extra ? ` (${extra})` : ""}`;
  results.push(line);
  console.log(line);
}

function assert(name, condition, extra = "") {
  record(name, Boolean(condition), extra);
  if (!condition) throw new Error(`Check failed: ${name}${extra ? ` (${extra})` : ""}`);
}

async function reqJson(urlPath, { method = "GET", body } = {}) {
  const headers = {};
  const init = { method, headers };
  if (method !== "GET") {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(body ?? {});
  }
  const res = await fetch(`${BASE}${urlPath}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, json, text };
}

const supabaseUrl = process.env.SUPABASE_URL?.trim() ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
const anonKey = process.env.SUPABASE_ANON_KEY?.trim() ?? "";

assert("env: SUPABASE_URL is set", supabaseUrl.length > 0);
assert("env: SUPABASE_SERVICE_ROLE_KEY is set", serviceKey.length > 0);
assert("env: SUPABASE_ANON_KEY is set", anonKey.length > 0);

const clientOpts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(supabaseUrl, serviceKey, clientOpts);
const anon = createClient(supabaseUrl, anonKey, clientOpts);

mkdirSync(RESULTS_DIR, { recursive: true });
const logFd = openSync(path.join(RESULTS_DIR, "supabase-live-server.log"), "w");

const childEnv = { ...process.env };
delete childEnv.DATA_BACKEND;

let server = null;
let createdProjectId = null;
let createdDnaId = null;
let cleanupFailed = false;

try {
  // 1. Service-role table reachability for all 7 tables
  for (const table of TABLES) {
    const { error } = await admin.from(table).select("*").limit(1);
    assert(`service_role select ${table}`, !error, error?.message ?? "reachable");
  }

  // 2. Start Next.js production server against Supabase
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
    env: childEnv,
    stdio: ["ignore", logFd, logFd],
  });

  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/skills`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {
      // Waiting for server startup.
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  assert("Next.js server ready on port 3101", ready, ready ? BASE : "timeout 60s");

  // 3. Full M1 API lifecycle against live Supabase
  const stamp = Date.now();
  const slug = `live-smoke-${stamp}`;
  const dnaName = `Live Smoke DNA ${stamp}`;

  const dnaListRes = await reqJson("/api/design-dna");
  assert("GET /api/design-dna returns built-in presets", dnaListRes.status === 200 && Array.isArray(dnaListRes.json?.entries) && dnaListRes.json.entries.length >= 1, `status=${dnaListRes.status}, count=${dnaListRes.json?.entries?.length ?? 0}`);
  const baseTokens = dnaListRes.json.entries[0].tokens;

  const createDnaRes = await reqJson("/api/design-dna", {
    method: "POST",
    body: { tokens: { ...baseTokens, name: dnaName } },
  });
  createdDnaId = createDnaRes.json?.id ?? null;
  assert("POST /api/design-dna creates custom DNA v1", createDnaRes.status === 200 && Boolean(createdDnaId) && createDnaRes.json?.version === 1, `status=${createDnaRes.status}, version=${createDnaRes.json?.version}`);

  const patchDnaRes = await reqJson(`/api/design-dna/${createdDnaId}`, {
    method: "PATCH",
    body: { tokens: { ...baseTokens, name: `${dnaName} v2` } },
  });
  assert("PATCH /api/design-dna/:id creates v2", patchDnaRes.status === 200 && patchDnaRes.json?.version === 2, `status=${patchDnaRes.status}, version=${patchDnaRes.json?.version}`);

  const createProjectRes = await reqJson("/api/skills", {
    method: "POST",
    body: {
      displayName: "Live Smoke Skill",
      slug,
      description: "Verifies live Supabase persistence. Use for smoke tests.",
      category: "design-system-tokens",
      dnaId: createdDnaId,
    },
  });
  createdProjectId = createProjectRes.json?.project?.id ?? null;
  assert(
    "POST /api/skills creates project with DNA v2 snapshot",
    createProjectRes.status === 200 &&
      Boolean(createdProjectId) &&
      createProjectRes.json?.project?.revision === 1 &&
      createProjectRes.json?.project?.status === "draft" &&
      createProjectRes.json?.config?.designDna?.sourceDnaVersion === 2,
    `status=${createProjectRes.status}, rev=${createProjectRes.json?.project?.revision}, dnaVer=${createProjectRes.json?.config?.designDna?.sourceDnaVersion}`,
  );

  const dupRes = await reqJson("/api/skills", {
    method: "POST",
    body: {
      displayName: "Live Smoke Skill Dup",
      slug,
      description: "Duplicate slug check.",
      category: "design-system-tokens",
      dnaId: createdDnaId,
    },
  });
  assert("POST /api/skills rejects duplicate slug (409 SLUG_TAKEN)", dupRes.status === 409 && dupRes.json?.error?.code === "SLUG_TAKEN", `status=${dupRes.status}, code=${dupRes.json?.error?.code}`);

  const conflictRes = await reqJson(`/api/skills/${createdProjectId}`, {
    method: "PATCH",
    body: { expectedRevision: 99, project: { version: "2.0.0" } },
  });
  assert("PATCH /api/skills/:id rejects stale revision (409 REVISION_CONFLICT)", conflictRes.status === 409 && conflictRes.json?.error?.code === "REVISION_CONFLICT", `status=${conflictRes.status}, code=${conflictRes.json?.error?.code}`);

  const updateRes = await reqJson(`/api/skills/${createdProjectId}`, {
    method: "PATCH",
    body: { expectedRevision: 1, project: { version: "1.0.1" } },
  });
  assert("PATCH /api/skills/:id updates project to revision 2", updateRes.status === 200 && updateRes.json?.project?.revision === 2 && updateRes.json?.project?.version === "1.0.1", `status=${updateRes.status}, rev=${updateRes.json?.project?.revision}, version=${updateRes.json?.project?.version}`);

  const genRes = await reqJson(`/api/skills/${createdProjectId}/generate`, { method: "POST", body: {} });
  const genPaths = (genRes.json?.files ?? []).map((f) => f.path);
  assert(
    "POST /api/skills/:id/generate writes 4 files (rev 3)",
    genRes.status === 200 && genRes.json?.project?.revision === 3 && EXPECTED_PATHS.every((p) => genPaths.includes(p)) && genPaths.length === 4,
    `status=${genRes.status}, rev=${genRes.json?.project?.revision}, files=${genPaths.length}`,
  );

  const skillMd = genRes.json.files.find((f) => f.path === "SKILL.md").content;
  const saveFileRes = await reqJson(`/api/skills/${createdProjectId}/files/SKILL.md`, {
    method: "PUT",
    body: { content: `${skillMd}\nLive Supabase custom note.\n`, expectedRevision: 3 },
  });
  assert("PUT /api/skills/:id/files/SKILL.md saves custom instruction (rev 4)", saveFileRes.status === 200 && saveFileRes.json?.project?.revision === 4, `status=${saveFileRes.status}, rev=${saveFileRes.json?.project?.revision}`);

  const unvalExportRes = await reqJson(`/api/skills/${createdProjectId}/export`, {
    method: "POST",
    body: { expectedRevision: 4 },
  });
  assert("POST /api/skills/:id/export blocked before validation (409 NOT_VALIDATED)", unvalExportRes.status === 409 && unvalExportRes.json?.error?.code === "NOT_VALIDATED", `status=${unvalExportRes.status}, code=${unvalExportRes.json?.error?.code}`);

  const valRes = await reqJson(`/api/skills/${createdProjectId}/validate`, { method: "POST", body: {} });
  assert(
    "POST /api/skills/:id/validate passes 18/18 with 0 errors",
    valRes.status === 200 && valRes.json?.report?.errors === 0 && valRes.json?.report?.findings?.length === 18 && valRes.json?.project?.status === "validated",
    `status=${valRes.status}, errors=${valRes.json?.report?.errors}, findings=${valRes.json?.report?.findings?.length}, state=${valRes.json?.project?.status}`,
  );

  const exportRes = await reqJson(`/api/skills/${createdProjectId}/export`, {
    method: "POST",
    body: { expectedRevision: 4 },
  });
  const snapshot = exportRes.json;
  assert(
    "POST /api/skills/:id/export creates snapshot with SHA-256",
    exportRes.status === 200 && typeof snapshot?.zip_sha256 === "string" && snapshot.zip_sha256.length === 64 && snapshot.zip_bytes > 0,
    `status=${exportRes.status}, bytes=${snapshot?.zip_bytes}`,
  );

  const dlRes = await fetch(`${BASE}/api/exports/${snapshot.id}/download`);
  const dlBuf = Buffer.from(await dlRes.arrayBuffer());
  const dlSha = createHash("sha256").update(dlBuf).digest("hex");
  const unzipped = unzipSync(new Uint8Array(dlBuf));
  const zipPaths = Object.keys(unzipped).sort();
  const zipSkillMd = strFromU8(unzipped["SKILL.md"] ?? new Uint8Array());
  assert(
    "GET /api/exports/:id/download ZIP hash and contents match",
    dlRes.status === 200 &&
      (dlRes.headers.get("content-type") ?? "").includes("application/zip") &&
      dlSha === snapshot.zip_sha256 &&
      zipPaths.length === 4 &&
      EXPECTED_PATHS.every((p) => zipPaths.includes(p)) &&
      zipSkillMd.includes("Live Supabase custom note."),
    `status=${dlRes.status}, shaMatch=${dlSha === snapshot.zip_sha256}, files=${zipPaths.length}`,
  );

  // 4. Live RLS verification with anon key BEFORE cleanup (test rows exist)
  for (const table of TABLES) {
    const { data, error } = await anon.from(table).select("*").limit(5);
    const visibleCount = Array.isArray(data) ? data.length : 0;
    const blockedOrEmpty = Boolean(error) || visibleCount === 0;
    assert(
      `anon RLS select blocked/empty on ${table}`,
      blockedOrEmpty,
      error ? `blocked (${error.code || error.message})` : `rows=${visibleCount}`,
    );
  }

  const anonProjectInsert = await anon.from("skill_projects").insert({
    display_name: "Anon Test",
    slug: `anon-test-${stamp}`,
    description: "Should fail under RLS.",
    category: "other",
  });
  assert(
    "anon RLS insert rejected on skill_projects",
    Boolean(anonProjectInsert.error),
    anonProjectInsert.error ? `rejected (${anonProjectInsert.error.code || anonProjectInsert.error.message})` : "ALLOWED (FAIL)",
  );

  const anonDnaInsert = await anon.from("design_dna").insert({
    name: `Anon DNA ${stamp}`,
    is_builtin: false,
  });
  assert(
    "anon RLS insert rejected on design_dna",
    Boolean(anonDnaInsert.error),
    anonDnaInsert.error ? `rejected (${anonDnaInsert.error.code || anonDnaInsert.error.message})` : "ALLOWED (FAIL)",
  );
} catch (err) {
  failed = true;
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  if (server && !server.killed) server.kill();
  closeSync(logFd);

  if (createdProjectId) {
    const { error: delErr } = await admin.from("skill_projects").delete().eq("id", createdProjectId);
    const { data: left, error: chkErr } = await admin.from("skill_projects").select("id").eq("id", createdProjectId);
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup test skill_projects row (and cascade)", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }

  if (createdDnaId) {
    const { error: delErr } = await admin.from("design_dna").delete().eq("id", createdDnaId);
    const { data: left, error: chkErr } = await admin.from("design_dna").select("id").eq("id", createdDnaId);
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup test design_dna row (and cascade)", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }
}

const total = results.length;
const passed = results.filter((r) => r.startsWith("PASS ")).length;
console.log(`\nSummary: ${passed}/${total} checks passed.`);
process.exitCode = !failed && !cleanupFailed ? 0 : 1;
