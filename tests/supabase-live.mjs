import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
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
  "skill_snapshots",
  "ai_provider_settings",
  "ai_proposals",
  "ai_provider_keys",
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

const supabaseUrl = process.env.SUPABASE_URL?.trim() ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
const anonKey = process.env.SUPABASE_ANON_KEY?.trim() ?? "";
const allowedEmail = process.env.ALLOWED_ADMIN_EMAIL?.trim() ?? "";
const testAdminEmail = process.env.TEST_ADMIN_EMAIL?.trim() ?? "";
const testAdminPassword = process.env.TEST_ADMIN_PASSWORD ?? "";

let cookieHeader = "";

function storeSetCookies(res) {
  const raw = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  if (!raw.length) return;
  const jar = new Map();
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) jar.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
  }
  for (const line of raw) {
    const pair = line.split(";")[0];
    const idx = pair.indexOf("=");
    if (idx <= 0) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (!v || /max-age=0/i.test(line)) jar.delete(k);
    else jar.set(k, v);
  }
  cookieHeader = [...jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}

async function reqJson(urlPath, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (auth && cookieHeader) headers.cookie = cookieHeader;
  const init = { method, headers, redirect: "manual" };
  if (method !== "GET") {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(body ?? {});
  }
  const res = await fetch(`${BASE}${urlPath}`, init);
  storeSetCookies(res);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, ok: res.ok, json, text, headers: res.headers };
}

assert("env: SUPABASE_URL is set", supabaseUrl.length > 0);
assert("env: SUPABASE_SERVICE_ROLE_KEY is set", serviceKey.length > 0);
assert("env: SUPABASE_ANON_KEY is set", anonKey.length > 0);
assert("env: ALLOWED_ADMIN_EMAIL is set", allowedEmail.length > 0);

const clientOpts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(supabaseUrl, serviceKey, clientOpts);
const anon = createClient(supabaseUrl, anonKey, clientOpts);

mkdirSync(RESULTS_DIR, { recursive: true });
const logFd = openSync(path.join(RESULTS_DIR, "supabase-live-server.log"), "w");

const childEnv = { ...process.env };
delete childEnv.DATA_BACKEND;

let server = null;
let createdProjectId = null;
let duplicatedProjectId = null;
let templateProjectId = null;
let importedProjectId = null;
let createdDnaId = null;
let ephemeralAdminId = null;
let ephemeralOtherId = null;
let createdTestAiKey = false;
let cleanupFailed = false;

try {
  // 1. Service-role table reachability for all 11 tables
  for (const table of TABLES) {
    const { error } = await admin.from(table).select("*").limit(1);
    assert(`service_role select ${table}`, !error, error?.message ?? "reachable");
  }

  const stamp = Date.now();
  let activeAdminEmail = "";
  let activeAdminPassword = "";
  let otherEmail = "";
  let otherPassword = "";

  if (testAdminEmail && testAdminPassword) {
    activeAdminEmail = testAdminEmail;
    activeAdminPassword = testAdminPassword;
    childEnv.ALLOWED_ADMIN_EMAIL = allowedEmail;
  } else {
    activeAdminEmail = `fsb-live-admin-${stamp}@example.com`;
    activeAdminPassword = randomBytes(24).toString("base64url");
    otherEmail = `fsb-live-other-${stamp}@example.com`;
    otherPassword = randomBytes(24).toString("base64url");

    const { data: adminCreated, error: adminCreateErr } = await admin.auth.admin.createUser({
      email: activeAdminEmail,
      password: activeAdminPassword,
      email_confirm: true,
    });
    assert(
      "create ephemeral allowlisted Supabase Auth user",
      !adminCreateErr && Boolean(adminCreated?.user?.id),
      adminCreateErr?.message ?? "created",
    );
    ephemeralAdminId = adminCreated.user.id;

    const { data: otherCreated, error: otherCreateErr } = await admin.auth.admin.createUser({
      email: otherEmail,
      password: otherPassword,
      email_confirm: true,
    });
    assert(
      "create ephemeral non-allowlisted Supabase Auth user",
      !otherCreateErr && Boolean(otherCreated?.user?.id),
      otherCreateErr?.message ?? "created",
    );
    ephemeralOtherId = otherCreated.user.id;

    childEnv.ALLOWED_ADMIN_EMAIL = activeAdminEmail;
  }

  // 2. Start Next.js production server against Supabase
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", PORT], {
    env: childEnv,
    stdio: ["ignore", logFd, logFd],
  });

  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${BASE}/api/auth/session`);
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

  // 2b. Verify unauthenticated access is fail-closed
  const unauthApi = await reqJson("/api/skills", { auth: false });
  assert(
    "unauthenticated GET /api/skills blocked (401)",
    unauthApi.status === 401,
    `status=${unauthApi.status}, code=${unauthApi.json?.error?.code}`,
  );
  const unauthPost = await reqJson("/api/skills", { method: "POST", body: { displayName: "Blocked" }, auth: false });
  assert(
    "unauthenticated POST /api/skills blocked (401)",
    unauthPost.status === 401,
    `status=${unauthPost.status}, code=${unauthPost.json?.error?.code}`,
  );
  const unauthPage = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
  const redirectLoc = unauthPage.headers.get("location") ?? "";
  assert(
    "unauthenticated GET /dashboard redirects to /login",
    unauthPage.status >= 300 && unauthPage.status < 400 && redirectLoc.includes("/login"),
    `status=${unauthPage.status}, location=${redirectLoc}`,
  );

  // 3. Full Supabase Auth + M1 API lifecycle against live Supabase
  const slug = `live-smoke-${stamp}`;
  const dnaName = `Live Smoke DNA ${stamp}`;

  const wrongPwRes = await reqJson("/api/auth/login", {
    method: "POST",
    body: { email: activeAdminEmail, password: "wrong-password-check" },
    auth: false,
  });
  assert(
    "POST /api/auth/login rejects wrong password (401 INVALID_CREDENTIALS)",
    wrongPwRes.status === 401 && wrongPwRes.json?.error?.code === "INVALID_CREDENTIALS" && !cookieHeader,
    `status=${wrongPwRes.status}, code=${wrongPwRes.json?.error?.code}`,
  );

  if (otherEmail && otherPassword) {
    const otherLoginRes = await reqJson("/api/auth/login", {
      method: "POST",
      body: { email: otherEmail, password: otherPassword },
      auth: false,
    });
    assert(
      "POST /api/auth/login rejects non-allowlisted user (403 FORBIDDEN)",
      otherLoginRes.status === 403 && otherLoginRes.json?.error?.code === "FORBIDDEN" && !cookieHeader,
      `status=${otherLoginRes.status}, code=${otherLoginRes.json?.error?.code}`,
    );
  }

  const loginRes = await reqJson("/api/auth/login", {
    method: "POST",
    body: { email: activeAdminEmail, password: activeAdminPassword },
    auth: false,
  });
  const loginSetCookies = typeof loginRes.headers.getSetCookie === "function" ? loginRes.headers.getSetCookie() : [];
  const hasAccessHttpOnly = loginSetCookies.some((c) => c.startsWith("fsb_access=") && /httponly/i.test(c));
  const hasRefreshHttpOnly = loginSetCookies.some((c) => c.startsWith("fsb_refresh=") && /httponly/i.test(c));
  assert(
    "POST /api/auth/login signs in allowlisted admin with HttpOnly cookies",
    loginRes.status === 200 && hasAccessHttpOnly && hasRefreshHttpOnly && Boolean(cookieHeader),
    `status=${loginRes.status}, accessHttpOnly=${hasAccessHttpOnly}, refreshHttpOnly=${hasRefreshHttpOnly}`,
  );

  const sessionRes = await reqJson("/api/auth/session");
  assert(
    "GET /api/auth/session confirms active allowlisted session",
    sessionRes.status === 200 &&
      sessionRes.json?.authEnabled === true &&
      sessionRes.json?.authenticated === true &&
      sessionRes.json?.email === activeAdminEmail.toLowerCase(),
    `status=${sessionRes.status}, authenticated=${sessionRes.json?.authenticated}`,
  );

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

  const dlRes = await fetch(`${BASE}/api/exports/${snapshot.id}/download`, { headers: { cookie: cookieHeader } });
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

  // 3b. M2 live API lifecycle (manual snapshot, visual fields, duplicate, archive/restore, snapshot restore)
  const manualSnapRes = await reqJson(`/api/skills/${createdProjectId}/snapshots`, {
    method: "POST",
    body: { label: "Live baseline before M2" },
  });
  const manualSnapId = manualSnapRes.json?.id ?? null;
  assert(
    "POST /api/skills/:id/snapshots creates manual checkpoint",
    manualSnapRes.status === 200 && Boolean(manualSnapId) && manualSnapRes.json?.source === "manual",
    `status=${manualSnapRes.status}, source=${manualSnapRes.json?.source}`,
  );

  const listSnapsRes = await reqJson(`/api/skills/${createdProjectId}/snapshots`);
  const snapSources = (listSnapsRes.json?.snapshots ?? []).map((s) => s.source);
  assert(
    "GET /api/skills/:id/snapshots lists manual and export snapshots",
    listSnapsRes.status === 200 && snapSources.includes("manual") && snapSources.includes("export"),
    `status=${listSnapsRes.status}, count=${snapSources.length}`,
  );

  const m2PatchRes = await reqJson(`/api/skills/${createdProjectId}`, {
    method: "PATCH",
    body: {
      expectedRevision: 4,
      layout: {
        template: "top-nav",
        sidebarWidth: 240,
        headerHeight: 64,
        containerMaxWidth: 1200,
        gridColumns: 8,
        stickyHeader: true,
        collapsibleSidebar: false,
        mobileNav: "bottom-bar",
      },
      components: {
        buttonVariant: "outline",
        buttonSize: "md",
        inputStyle: "filled",
        cardStyle: "elevated",
        states: { hover: "lift", focusRingPx: 3, disabledOpacity: 0.5, loadingIndicator: "skeleton" },
      },
      responsive: {
        breakpoints: { mobileMax: 600, tabletMax: 1020, desktopMin: 1200 },
        mobileLayout: "compact-grid",
        tabletLayout: "two-column",
        desktopLayout: "top-nav-grid",
        typeScale: "fluid",
        spacingScale: "adaptive",
        hideSecondaryOnMobile: true,
      },
      authUi: {
        template: "split-screen",
        formPosition: "right",
        cardWidth: 460,
        background: "split-brand",
        inputStyle: "filled",
        buttonStyle: "full-width",
        showPasswordToggle: false,
        validationStyle: "summary",
        loadingStyle: "button-spinner",
      },
    },
  });
  assert(
    "PATCH /api/skills/:id persists M2 visual sections (rev 5, stale)",
    m2PatchRes.status === 200 &&
      m2PatchRes.json?.project?.revision === 5 &&
      m2PatchRes.json?.stale === true &&
      m2PatchRes.json?.config?.authUi?.template === "split-screen",
    `status=${m2PatchRes.status}, rev=${m2PatchRes.json?.project?.revision}, stale=${m2PatchRes.json?.stale}`,
  );

  const m2GenRes = await reqJson(`/api/skills/${createdProjectId}/generate`, { method: "POST", body: {} });
  const m2Cmp = (m2GenRes.json?.files ?? []).find((f) => f.path === "references/components.md")?.content ?? "";
  assert(
    "POST /api/skills/:id/generate enriches references/components.md (rev 6)",
    m2GenRes.status === 200 &&
      m2GenRes.json?.project?.revision === 6 &&
      m2Cmp.includes("## Layout") &&
      m2Cmp.includes("## Component Styling & States") &&
      m2Cmp.includes("## Responsive Breakpoints") &&
      m2Cmp.includes("## Authentication UI"),
    `status=${m2GenRes.status}, rev=${m2GenRes.json?.project?.revision}`,
  );

  const dupProjRes = await reqJson(`/api/skills/${createdProjectId}/duplicate`, { method: "POST", body: {} });
  duplicatedProjectId = dupProjRes.json?.project?.id ?? null;
  assert(
    "POST /api/skills/:id/duplicate creates copy project",
    dupProjRes.status === 200 && Boolean(duplicatedProjectId) && dupProjRes.json?.project?.slug.endsWith("-copy"),
    `status=${dupProjRes.status}, slug=${dupProjRes.json?.project?.slug}`,
  );

  const archiveRes = await reqJson(`/api/skills/${duplicatedProjectId}/archive`, {
    method: "POST",
    body: { archived: true, expectedRevision: 1 },
  });
  assert(
    "POST /api/skills/:id/archive archives copy project",
    archiveRes.status === 200 && archiveRes.json?.project?.status === "archived" && archiveRes.json?.project?.revision === 2,
    `status=${archiveRes.status}, state=${archiveRes.json?.project?.status}`,
  );

  const unarchiveRes = await reqJson(`/api/skills/${duplicatedProjectId}/archive`, {
    method: "POST",
    body: { archived: false, expectedRevision: 2 },
  });
  assert(
    "POST /api/skills/:id/archive restores copy project",
    unarchiveRes.status === 200 && unarchiveRes.json?.project?.status === "draft" && unarchiveRes.json?.project?.revision === 3,
    `status=${unarchiveRes.status}, state=${unarchiveRes.json?.project?.status}`,
  );

  const restoreRes = await reqJson(`/api/skills/${createdProjectId}/snapshots/${manualSnapId}/restore`, {
    method: "POST",
    body: { expectedRevision: 6 },
  });
  assert(
    "POST /api/skills/:id/snapshots/:snapId/restore restores baseline (rev 7)",
    restoreRes.status === 200 && restoreRes.json?.project?.revision === 7 && restoreRes.json?.project?.status === "draft",
    `status=${restoreRes.status}, rev=${restoreRes.json?.project?.revision}`,
  );

  const afterRestoreSnaps = await reqJson(`/api/skills/${createdProjectId}/snapshots`);
  const hasPreRestore = (afterRestoreSnaps.json?.snapshots ?? []).some((s) => s.source === "pre-restore");
  assert(
    "restore creates automatic pre-restore checkpoint in live DB",
    afterRestoreSnaps.status === 200 && hasPreRestore,
    `hasPreRestore=${hasPreRestore}`,
  );

  // 3c. M3 live API lifecycle (embed security rejection, safe motion+embeds, templates, safe import)
  const unsafeEmbedRes = await reqJson(`/api/skills/${createdProjectId}`, {
    method: "PATCH",
    body: {
      expectedRevision: 7,
      embeds: {
        contentType: "iframe",
        aspectRatio: "16:9",
        maxWidthPx: 960,
        responsive: true,
        loading: "lazy",
        sandbox: ["allow-scripts", "allow-same-origin"],
        allowedOrigins: [],
        fallbackText: "Fallback text.",
      },
    },
  });
  assert(
    "PATCH /api/skills/:id rejects unsafe embed sandbox (400 VALIDATION_FAILED)",
    unsafeEmbedRes.status === 400 && unsafeEmbedRes.json?.error?.code === "VALIDATION_FAILED",
    `status=${unsafeEmbedRes.status}, code=${unsafeEmbedRes.json?.error?.code}`,
  );

  const m3PatchRes = await reqJson(`/api/skills/${createdProjectId}`, {
    method: "PATCH",
    body: {
      expectedRevision: 7,
      motion: {
        preset: "snappy",
        durationMs: 140,
        easing: "cubic-bezier(0.22,1,0.36,1)",
        transitionProperties: ["opacity", "transform"],
        hoverAnimation: "lift",
        pageTransition: "slide-up",
        loadingAnimation: "skeleton",
        reducedMotion: "disable",
      },
      embeds: {
        contentType: "dashboard",
        aspectRatio: "16:9",
        maxWidthPx: 1000,
        responsive: true,
        loading: "lazy",
        sandbox: ["allow-scripts", "allow-popups"],
        allowedOrigins: ["https://charts.example.com"],
        fallbackText: "Open analytics report directly.",
      },
    },
  });
  assert(
    "PATCH /api/skills/:id persists M3 motion and safe embeds (rev 8)",
    m3PatchRes.status === 200 && m3PatchRes.json?.project?.revision === 8,
    `status=${m3PatchRes.status}, rev=${m3PatchRes.json?.project?.revision}`,
  );

  const tplListRes = await reqJson("/api/templates");
  assert(
    "GET /api/templates returns curated built-in templates",
    tplListRes.status === 200 && Array.isArray(tplListRes.json?.templates) && tplListRes.json.templates.length >= 4,
    `status=${tplListRes.status}, count=${tplListRes.json?.templates?.length ?? 0}`,
  );

  const tplCreateRes = await reqJson("/api/templates", {
    method: "POST",
    body: { templateId: tplListRes.json.templates[0].id, slug: `live-tpl-${stamp}` },
  });
  templateProjectId = tplCreateRes.json?.project?.id ?? null;
  assert(
    "POST /api/templates creates skill project from template",
    tplCreateRes.status === 200 && Boolean(templateProjectId) && tplCreateRes.json?.files?.length === 4,
    `status=${tplCreateRes.status}, files=${tplCreateRes.json?.files?.length ?? 0}`,
  );

  const importRes = await reqJson("/api/skills/import", {
    method: "POST",
    body: {
      mode: "markdown",
      slug: `live-import-${stamp}`,
      content: "---\nname: live-import\ndescription: Verifies live safe import. Use for tests.\nmetadata:\n  version: \"1.0.0\"\n---\n\nLive imported custom note.\n",
    },
  });
  importedProjectId = importRes.json?.detail?.project?.id ?? null;
  const importedSkillMd = (importRes.json?.detail?.files ?? []).find((f) => f.path === "SKILL.md")?.content ?? "";
  assert(
    "POST /api/skills/import preserves custom instructions in live DB",
    importRes.status === 200 && Boolean(importedProjectId) && importedSkillMd.includes("Live imported custom note."),
    `status=${importRes.status}`,
  );

  // 3d. M4 live API lifecycle (AI settings, key vault, connection test, generate proposal, apply with pre-restore, refine & reject)
  const aiGetRes = await reqJson("/api/ai/settings");
  assert(
    "GET /api/ai/settings returns 5 providers with builtin configured and groq listed",
    aiGetRes.status === 200 &&
      Array.isArray(aiGetRes.json?.providers) &&
      aiGetRes.json.providers.length === 5 &&
      aiGetRes.json.providers.some((p) => p.id === "builtin" && p.configured === true) &&
      aiGetRes.json.providers.some((p) => p.id === "groq"),
    `status=${aiGetRes.status}, providers=${aiGetRes.json?.providers?.length ?? 0}`,
  );

  const aiTestRes = await reqJson("/api/ai/test", {
    method: "POST",
    body: { provider: "builtin", model: "heuristic-v1" },
  });
  assert(
    "POST /api/ai/test verifies builtin provider connection",
    aiTestRes.status === 200 && aiTestRes.json?.ok === true && aiTestRes.json?.provider === "builtin",
    `status=${aiTestRes.status}, ok=${aiTestRes.json?.ok}`,
  );

  const syntheticGroqKey = "gsk_LiveSmokeTestKey1234567890";
  const saveKeyRes = await reqJson("/api/ai/keys", {
    method: "POST",
    body: { provider: "groq", apiKey: syntheticGroqKey },
  });
  if (saveKeyRes.ok) createdTestAiKey = true;
  const savedGroq = (saveKeyRes.json?.providers ?? []).find((p) => p.id === "groq");
  assert(
    "POST /api/ai/keys saves encrypted key and returns masked hint without leaking secret",
    saveKeyRes.status === 200 &&
      savedGroq?.configured === true &&
      savedGroq?.source === "db" &&
      savedGroq?.keyHint === "gsk_••••7890" &&
      !saveKeyRes.text.includes(syntheticGroqKey) &&
      !saveKeyRes.text.includes("v1:"),
    `status=${saveKeyRes.status}, source=${savedGroq?.source}, hint=${savedGroq?.keyHint}`,
  );

  const { data: keyRow, error: keyRowErr } = await admin
    .from("ai_provider_keys")
    .select("provider, encrypted_key, key_hint")
    .eq("provider", "groq")
    .single();
  assert(
    "service_role verifies ai_provider_keys stores v1: ciphertext only",
    !keyRowErr &&
      typeof keyRow?.encrypted_key === "string" &&
      keyRow.encrypted_key.startsWith("v1:") &&
      !keyRow.encrypted_key.includes(syntheticGroqKey) &&
      keyRow.key_hint === "gsk_••••7890",
    keyRowErr?.message ?? `prefix=${keyRow?.encrypted_key?.slice(0, 3)}, hint=${keyRow?.key_hint}`,
  );

  const { data: anonKeyRows, error: anonKeyErr } = await anon.from("ai_provider_keys").select("*").limit(5);
  const anonKeyCount = Array.isArray(anonKeyRows) ? anonKeyRows.length : 0;
  assert(
    "anon RLS blocks reading populated ai_provider_keys row",
    Boolean(anonKeyErr) || anonKeyCount === 0,
    anonKeyErr ? `blocked (${anonKeyErr.code || anonKeyErr.message})` : `rows=${anonKeyCount}`,
  );

  const delKeyRes = await reqJson("/api/ai/keys", {
    method: "DELETE",
    body: { provider: "groq" },
  });
  const deletedGroq = (delKeyRes.json?.providers ?? []).find((p) => p.id === "groq");
  assert(
    "DELETE /api/ai/keys removes saved DB key",
    delKeyRes.status === 200 && deletedGroq?.source !== "db",
    `status=${delKeyRes.status}, source=${deletedGroq?.source}`,
  );
  if (delKeyRes.ok && deletedGroq?.source !== "db") createdTestAiKey = false;

  const aiPatchRes = await reqJson("/api/ai/settings", {
    method: "PATCH",
    body: { active_provider: "builtin", model: "heuristic-v1", default_variants: 2, max_requests_per_hour: 30 },
  });
  assert(
    "PATCH /api/ai/settings persists builtin provider settings",
    aiPatchRes.status === 200 && aiPatchRes.json?.settings?.active_provider === "builtin",
    `status=${aiPatchRes.status}`,
  );

  const aiGenRes = await reqJson(`/api/skills/${createdProjectId}/ai/proposals`, {
    method: "POST",
    body: { prompt: "Dark developer console with green accents and snappy motion", mode: "generate", variantCount: 2 },
  });
  const aiPropId = aiGenRes.json?.id ?? null;
  assert(
    "POST /api/skills/:id/ai/proposals creates pending proposal",
    aiGenRes.status === 200 && Boolean(aiPropId) && aiGenRes.json?.status === "pending" && aiGenRes.json?.variants?.length === 2,
    `status=${aiGenRes.status}, variants=${aiGenRes.json?.variants?.length ?? 0}`,
  );

  const aiListRes = await reqJson(`/api/skills/${createdProjectId}/ai/proposals`);
  assert(
    "GET /api/skills/:id/ai/proposals lists created proposal",
    aiListRes.status === 200 && (aiListRes.json?.proposals ?? []).some((p) => p.id === aiPropId),
    `status=${aiListRes.status}, count=${aiListRes.json?.proposals?.length ?? 0}`,
  );

  const aiApplyRes = await reqJson(`/api/skills/${createdProjectId}/ai/proposals/${aiPropId}/apply`, {
    method: "POST",
    body: { variantIndex: 0, expectedRevision: 8 },
  });
  assert(
    "POST /api/skills/:id/ai/proposals/:propId/apply applies variant (rev 9)",
    aiApplyRes.status === 200 && aiApplyRes.json?.project?.revision === 9 && aiApplyRes.json?.project?.status === "draft",
    `status=${aiApplyRes.status}, rev=${aiApplyRes.json?.project?.revision}`,
  );

  const aiRefineRes = await reqJson(`/api/skills/${createdProjectId}/ai/proposals`, {
    method: "POST",
    body: { prompt: "Warm editorial blog with comfortable spacing", mode: "refine", variantCount: 1 },
  });
  const refinePropId = aiRefineRes.json?.id ?? null;
  const aiRejectRes = await reqJson(`/api/skills/${createdProjectId}/ai/proposals/${refinePropId}/reject`, {
    method: "POST",
    body: {},
  });
  assert(
    "M4 refine proposal creates pending turn and rejects cleanly",
    aiRefineRes.status === 200 && aiRefineRes.json?.mode === "refine" && aiRejectRes.status === 200 && aiRejectRes.json?.status === "rejected",
    `refine=${aiRefineRes.status}, reject=${aiRejectRes.status}`,
  );

  const logoutRes = await reqJson("/api/auth/logout", { method: "POST", body: {} });
  assert(
    "POST /api/auth/logout clears session cookies",
    logoutRes.status === 200 && !cookieHeader,
    `status=${logoutRes.status}, cookieCleared=${!cookieHeader}`,
  );

  const afterLogoutRes = await reqJson("/api/skills");
  assert(
    "GET /api/skills blocked after logout (401 UNAUTHORIZED)",
    afterLogoutRes.status === 401 && afterLogoutRes.json?.error?.code === "UNAUTHORIZED",
    `status=${afterLogoutRes.status}, code=${afterLogoutRes.json?.error?.code}`,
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

  const anonSnapInsert = await anon.from("skill_snapshots").insert({
    project_id: createdProjectId,
    revision: 99,
    version: "1.0.0",
    label: "Anon Snapshot",
    source: "manual",
    config: {},
    files: [],
  });
  assert(
    "anon RLS insert rejected on skill_snapshots",
    Boolean(anonSnapInsert.error),
    anonSnapInsert.error ? `rejected (${anonSnapInsert.error.code || anonSnapInsert.error.message})` : "ALLOWED (FAIL)",
  );

  const anonAiSettingsInsert = await anon.from("ai_provider_settings").insert({
    id: "default",
    active_provider: "builtin",
    model: "heuristic-v1",
  });
  assert(
    "anon RLS insert rejected on ai_provider_settings",
    Boolean(anonAiSettingsInsert.error),
    anonAiSettingsInsert.error ? `rejected (${anonAiSettingsInsert.error.code || anonAiSettingsInsert.error.message})` : "ALLOWED (FAIL)",
  );

  const anonAiPropInsert = await anon.from("ai_proposals").insert({
    project_id: createdProjectId,
    mode: "generate",
    provider: "builtin",
    model: "heuristic-v1",
    prompt: "Anon AI test",
    variants: [],
    status: "pending",
  });
  assert(
    "anon RLS insert rejected on ai_proposals",
    Boolean(anonAiPropInsert.error),
    anonAiPropInsert.error ? `rejected (${anonAiPropInsert.error.code || anonAiPropInsert.error.message})` : "ALLOWED (FAIL)",
  );

  const anonAiKeyInsert = await anon.from("ai_provider_keys").insert({
    provider: "groq",
    encrypted_key: "v1:anon",
    key_hint: "anon",
  });
  assert(
    "anon RLS insert rejected on ai_provider_keys",
    Boolean(anonAiKeyInsert.error),
    anonAiKeyInsert.error ? `rejected (${anonAiKeyInsert.error.code || anonAiKeyInsert.error.message})` : "ALLOWED (FAIL)",
  );
} catch (err) {
  failed = true;
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  if (server && !server.killed) server.kill();
  closeSync(logFd);

  if (importedProjectId) {
    const { error: delErr } = await admin.from("skill_projects").delete().eq("id", importedProjectId);
    const { data: left, error: chkErr } = await admin.from("skill_projects").select("id").eq("id", importedProjectId);
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup imported skill_projects row (and cascade)", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }

  if (templateProjectId) {
    const { error: delErr } = await admin.from("skill_projects").delete().eq("id", templateProjectId);
    const { data: left, error: chkErr } = await admin.from("skill_projects").select("id").eq("id", templateProjectId);
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup template skill_projects row (and cascade)", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }

  if (duplicatedProjectId) {
    const { error: delErr } = await admin.from("skill_projects").delete().eq("id", duplicatedProjectId);
    const { data: left, error: chkErr } = await admin.from("skill_projects").select("id").eq("id", duplicatedProjectId);
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup duplicated skill_projects row (and cascade)", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }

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

  if (createdTestAiKey) {
    const { error: delErr } = await admin.from("ai_provider_keys").delete().eq("provider", "groq");
    const { data: left, error: chkErr } = await admin.from("ai_provider_keys").select("provider").eq("provider", "groq");
    const ok = !delErr && !chkErr && Array.isArray(left) && left.length === 0;
    if (!ok) cleanupFailed = true;
    record("cleanup test ai_provider_keys row", ok, delErr?.message ?? chkErr?.message ?? `left=${left?.length ?? "?"}`);
  }

  if (ephemeralAdminId) {
    const { error: delErr } = await admin.auth.admin.deleteUser(ephemeralAdminId);
    const ok = !delErr;
    if (!ok) cleanupFailed = true;
    record("cleanup ephemeral allowlisted auth user", ok, delErr?.message ?? "deleted");
  }

  if (ephemeralOtherId) {
    const { error: delErr } = await admin.auth.admin.deleteUser(ephemeralOtherId);
    const ok = !delErr;
    if (!ok) cleanupFailed = true;
    record("cleanup ephemeral non-allowlisted auth user", ok, delErr?.message ?? "deleted");
  }
}

const total = results.length;
const passed = results.filter((r) => r.startsWith("PASS ")).length;
console.log(`\nSummary: ${passed}/${total} checks passed.`);
process.exitCode = !failed && !cleanupFailed ? 0 : 1;
