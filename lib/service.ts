import { decryptApiKey, encryptApiKey, maskApiKey } from "./ai/crypto";
import { mergeVariantPatch } from "./ai/merge";
import { generateAiVariants, listProviderStatuses, PROVIDER_CATALOG, testProviderConnection, validateImageReference } from "./ai/providers";
import { packagePathsFor } from "./constants";
import { DuplicateError, type Store } from "./db/store";
import { ApiError } from "./errors";
import { buildZip, describeFiles, MAX_ZIP_BYTES, sha256 } from "./exporter";
import { DEFAULT_TAIL, generateHeads, splitFile } from "./generator";
import { parseSkillImport, type ImportInput } from "./importer";
import { BUILTIN_DNA, DEFAULT_DNA } from "./presets";
import { defaultRules } from "./rules";
import { configErrors } from "./schema";
import { SKILL_TEMPLATES } from "./templates";
import { defaultTestingConfig, defaultTestingRules } from "./testing";
import type {
  AiExternalProviderId,
  AiProposalMode,
  AiProposalRow,
  AiProviderId,
  AiProviderKeyRow,
  AiProviderSettingsRow,
  AuthUiConfig,
  BuilderType,
  ComponentsConfig,
  DesignDna,
  DnaEntry,
  EmbedsConfig,
  ExportRow,
  FileMap,
  FileRow,
  LayoutConfig,
  MotionConfig,
  ProjectDetail,
  ProjectMeta,
  ProjectRow,
  Report,
  ResponsiveConfig,
  Rules,
  SkillConfig,
  SnapshotFile,
  SnapshotRow,
  SnapshotSource,
  TestingConfig,
  TestingProfileId,
} from "./types";
import { countFailed, validatePackage } from "./validator";

const MAX_FILE_CHARS = 200_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** Key order independent: jsonb does not keep the order objects were written in. */
const stable = (x: unknown): string =>
  JSON.stringify(x, (_, v) => (isObject(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v));

export type NewProject = Partial<Pick<ProjectMeta, "displayName" | "slug" | "description" | "category" | "tags" | "version" | "startMode" | "builderMode">> & {
  dnaId?: string;
  builderType?: BuilderType;
  testingProfile?: TestingProfileId;
};
export type ProjectPatch = {
  expectedRevision: number;
  project?: Partial<ProjectMeta>;
  designDna?: DesignDna;
  rules?: Rules;
  layout?: LayoutConfig;
  components?: ComponentsConfig;
  responsive?: ResponsiveConfig;
  authUi?: AuthUiConfig;
  motion?: MotionConfig;
  embeds?: EmbedsConfig;
  testing?: TestingConfig;
};

function assertConfig(config: unknown, draft: boolean) {
  const fields = configErrors(config, { draft });
  if (fields.length) throw new ApiError(400, "VALIDATION_FAILED", "Some values are not valid.", fields);
}

const columns = (p: ProjectMeta) => ({
  display_name: p.displayName,
  slug: p.slug,
  description: p.description,
  category: p.category,
  tags: p.tags ?? [],
  version: p.version,
  target_agent: p.targetAgent,
});

export function makeService(store: Store) {
  async function row(id: string): Promise<ProjectRow> {
    const [found] = UUID.test(id) ? await store.list<ProjectRow>("skill_projects", { id }) : [];
    if (!found) throw new ApiError(404, "NOT_FOUND", "Skill not found.");
    return found;
  }

  const slugTaken = async (slug: string) => {
    const used = new Set((await store.list<ProjectRow>("skill_projects")).map((p) => p.slug));
    let n = 2;
    let next = slug;
    while (used.has(next)) next = `${slug.slice(0, 60)}-${n++}`;
    return new ApiError(409, "SLUG_TAKEN", `The slug "${slug}" is already used. Try "${next}".`, [{ path: "project.slug", message: `already used; try ${next}` }]);
  };

  /** Bumps the revision only if nobody else saved since `expected`. */
  async function bump(id: string, expected: number, patch: Record<string, unknown> = {}) {
    const hit = await store.update<ProjectRow>("skill_projects", { id, revision: expected }, { revision: expected + 1, status: "draft", ...patch });
    if (!hit.length) throw new ApiError(409, "REVISION_CONFLICT", "This skill was changed somewhere else. Reload the page to continue.");
    return hit[0];
  }

  function snapshotFilesOf(files: FileRow[]): SnapshotFile[] {
    return files.map((f) => ({ path: f.path, generated_content: f.generated_content, content: f.content }));
  }

  function nextCopySlug(base: string, used: Set<string>): string {
    const stem = base.slice(0, 56).replace(/-+$/, "");
    let candidate = `${stem}-copy`;
    let n = 2;
    while (used.has(candidate)) {
      const suffix = `-copy-${n++}`;
      candidate = `${base.slice(0, 64 - suffix.length).replace(/-+$/, "")}${suffix}`;
    }
    return candidate;
  }

  function nextUniqueSlug(base: string, used: Set<string>): string {
    if (!used.has(base)) return base;
    let n = 2;
    let candidate = base;
    while (used.has(candidate)) {
      const suffix = `-${n++}`;
      candidate = `${base.slice(0, 64 - suffix.length).replace(/-+$/, "")}${suffix}`;
    }
    return candidate;
  }

  async function detail(id: string): Promise<ProjectDetail> {
    const project = await row(id);
    const [cfg] = await store.list<{ config: SkillConfig }>("skill_configs", { project_id: id });
    if (!cfg) throw new ApiError(500, "CONFIG_MISSING", "The configuration of this skill is missing.");
    const files = await store.list<FileRow>("instruction_files", { project_id: id });
    const reports = await store.list<Report>("validation_reports", { project_id: id, revision: project.revision });
    const exports = await store.list<ExportRow>("export_snapshots", { project_id: id });
    const newest = <T extends { created_at: string }>(list: T[]) => [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    let stale = false;
    if (files.length && !configErrors(cfg.config).length) {
      const heads = generateHeads(cfg.config);
      stale = files.some((f) => splitFile(f.generated_content).head !== heads[f.path]);
    } else if (files.length) stale = true;
    const last = newest(exports);
    const expectedPaths = packagePathsFor(cfg.config.project.builderType);
    files.sort((a, b) => expectedPaths.indexOf(a.path) - expectedPaths.indexOf(b.path));
    return {
      project,
      config: cfg.config,
      files,
      report: newest(reports) ?? null,
      stale,
      lastExport: last ? (({ files: _files, ...rest }) => rest)(last) : null,
    };
  }

  const fileMap = (files: FileRow[]): FileMap => Object.fromEntries(files.map((f) => [f.path, f.content]));

  async function listDna(): Promise<DnaEntry[]> {
    const own = await store.list<{ id: string; name: string }>("design_dna");
    const versions = await store.list<{ dna_id: string; version: number; tokens: DesignDna }>("design_dna_versions");
    const custom = own.map((d) => {
      const latest = versions.filter((v) => v.dna_id === d.id).sort((a, b) => b.version - a.version)[0];
      return latest && { id: d.id, builtin: false, version: latest.version, description: "Your own Design DNA.", tokens: latest.tokens };
    });
    return [...BUILTIN_DNA, ...custom.filter((d): d is DnaEntry => !!d)];
  }

  async function snapshotOf(dnaId: string): Promise<DesignDna> {
    const entry = (await listDna()).find((d) => d.id === dnaId);
    if (!entry) throw new ApiError(404, "NOT_FOUND", "Design DNA not found.");
    return { ...structuredClone(entry.tokens), sourceDnaId: entry.id, sourceDnaVersion: entry.version };
  }

  function assertDna(tokens: unknown) {
    const probe: SkillConfig = {
      schemaVersion: "1",
      project: { displayName: "x", slug: "x", description: "x", category: "other", version: "1.0.0", targetAgent: "antigravity", builderMode: "guided", startMode: "blank" },
      designDna: tokens as DesignDna,
      rules: defaultRules(),
    };
    assertConfig(probe, false);
  }

  return {
    detail,
    listDna,

    async listProjects() {
      const all = await store.list<ProjectRow>("skill_projects");
      const exports = await store.list<Pick<ExportRow, "project_id" | "revision">>("export_snapshots");
      const latestExportByProject = new Map<string, number>();
      for (const exp of exports) {
        const prev = latestExportByProject.get(exp.project_id);
        if (prev === undefined || exp.revision > prev) latestExportByProject.set(exp.project_id, exp.revision);
      }
      return all
        .map((p) => {
          const lastRev = latestExportByProject.get(p.id) ?? null;
          return {
            ...p,
            last_exported_revision: lastRev,
            export_outdated: lastRev !== null && lastRev < p.revision,
          };
        })
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at) || a.id.localeCompare(b.id));
    },

    async createProject(input: NewProject) {
      const builderType: BuilderType = input.builderType === "testing" ? "testing" : "frontend";
      const project: ProjectMeta = {
        displayName: String(input.displayName ?? "").trim(),
        slug: String(input.slug ?? "").trim(),
        description: String(input.description ?? "").trim(),
        category: input.category ?? "",
        tags: input.tags ?? [],
        version: input.version ?? "1.0.0",
        targetAgent: "antigravity",
        ...(builderType === "testing" ? { builderType: "testing" } : {}),
        builderMode:
          builderType === "testing" && input.builderMode === "ai"
            ? "guided"
            : input.builderMode === "visual" || input.builderMode === "ai"
              ? input.builderMode
              : "guided",
        startMode: input.startMode ?? "blank",
      };
      const designDna = input.dnaId ? await snapshotOf(input.dnaId) : await snapshotOf(DEFAULT_DNA.id);
      const config: SkillConfig =
        builderType === "testing"
          ? {
              schemaVersion: "1",
              project,
              designDna,
              rules: defaultTestingRules(),
              testing: defaultTestingConfig(input.testingProfile),
            }
          : { schemaVersion: "1", project, designDna, rules: defaultRules() };
      assertConfig(config, false);
      let created: ProjectRow;
      try {
        created = await store.insert<ProjectRow>("skill_projects", { ...columns(project), status: "draft", revision: 1 });
      } catch (e) {
        if (e instanceof DuplicateError) throw await slugTaken(project.slug);
        throw e;
      }
      try {
        await store.upsert("skill_configs", { project_id: created.id, schema_version: "1", config }, ["project_id"]);
      } catch (e) {
        await store.remove("skill_projects", { id: created.id });
        throw e;
      }
      return detail(created.id);
    },

    async createFromTemplate(templateId: string, overrides?: { displayName?: unknown; slug?: unknown }) {
      const template = SKILL_TEMPLATES.find((t) => t.id === templateId);
      if (!template) throw new ApiError(404, "NOT_FOUND", "Template not found.");

      const config: SkillConfig = structuredClone(template.config);
      const overrideName = typeof overrides?.displayName === "string" ? overrides.displayName.trim() : "";
      if (overrideName) config.project.displayName = overrideName.slice(0, 80);

      const used = new Set((await store.list<ProjectRow>("skill_projects")).map((p) => p.slug));
      const overrideSlug = typeof overrides?.slug === "string" ? overrides.slug.trim() : "";
      config.project.slug = overrideSlug ? overrideSlug : nextUniqueSlug(config.project.slug, used);
      assertConfig(config, false);

      let created: ProjectRow;
      try {
        created = await store.insert<ProjectRow>("skill_projects", { ...columns(config.project), status: "draft", revision: 1 });
      } catch (e) {
        if (e instanceof DuplicateError) throw await slugTaken(config.project.slug);
        throw e;
      }
      try {
        await store.upsert("skill_configs", { project_id: created.id, schema_version: "1", config }, ["project_id"]);
        const heads = generateHeads(config);
        for (const path of packagePathsFor(config.project.builderType)) {
          const content = heads[path] + DEFAULT_TAIL;
          await store.upsert("instruction_files", { project_id: created.id, path, content, generated_content: content }, ["project_id", "path"]);
        }
      } catch (e) {
        await store.remove("skill_projects", { id: created.id });
        throw e;
      }
      return detail(created.id);
    },

    async importSkill(input: ImportInput) {
      const parsed = parseSkillImport(input);
      const used = new Set((await store.list<ProjectRow>("skill_projects")).map((p) => p.slug));
      const slug = parsed.explicitSlug ? parsed.slug : nextUniqueSlug(parsed.slug, used);

      const designDna = await snapshotOf(DEFAULT_DNA.id);
      const config: SkillConfig = {
        schemaVersion: "1",
        project: {
          displayName: parsed.displayName,
          slug,
          description: parsed.description,
          category: parsed.category,
          tags: [],
          version: parsed.version,
          targetAgent: "antigravity",
          ...(parsed.builderType === "testing" ? { builderType: "testing" } : {}),
          builderMode: "guided",
          startMode: "blank",
        },
        designDna,
        rules: parsed.builderType === "testing" ? defaultTestingRules() : defaultRules(),
        ...(parsed.builderType === "testing" ? { testing: defaultTestingConfig() } : {}),
      };
      assertConfig(config, false);

      let created: ProjectRow;
      try {
        created = await store.insert<ProjectRow>("skill_projects", { ...columns(config.project), status: "draft", revision: 1 });
      } catch (e) {
        if (e instanceof DuplicateError) throw await slugTaken(config.project.slug);
        throw e;
      }
      try {
        await store.upsert("skill_configs", { project_id: created.id, schema_version: "1", config }, ["project_id"]);
        const heads = generateHeads(config);
        for (const path of packagePathsFor(config.project.builderType)) {
          const tail = parsed.tails[path] ?? DEFAULT_TAIL;
          const content = heads[path] + tail;
          const generated = heads[path] + DEFAULT_TAIL;
          await store.upsert("instruction_files", { project_id: created.id, path, content, generated_content: generated }, ["project_id", "path"]);
        }
      } catch (e) {
        await store.remove("skill_projects", { id: created.id });
        throw e;
      }
      return { detail: await detail(created.id), importedFiles: parsed.importedFiles };
    },

    async updateProject(id: string, patch: ProjectPatch) {
      const current = await detail(id);
      if (current.project.revision !== patch.expectedRevision) await bump(id, patch.expectedRevision);
      const config: SkillConfig = {
        ...current.config,
        project: { ...current.config.project, ...(isObject(patch.project) ? patch.project : {}) },
        designDna: patch.designDna ?? current.config.designDna,
        rules: patch.rules ?? current.config.rules,
        ...(patch.layout !== undefined ? { layout: patch.layout } : {}),
        ...(patch.components !== undefined ? { components: patch.components } : {}),
        ...(patch.responsive !== undefined ? { responsive: patch.responsive } : {}),
        ...(patch.authUi !== undefined ? { authUi: patch.authUi } : {}),
        ...(patch.motion !== undefined ? { motion: patch.motion } : {}),
        ...(patch.embeds !== undefined ? { embeds: patch.embeds } : {}),
        ...(patch.testing !== undefined ? { testing: patch.testing } : {}),
      };
      assertConfig(config, true);
      if (stable(config) === stable(current.config)) return current;
      try {
        await bump(id, patch.expectedRevision, columns(config.project));
      } catch (e) {
        if (e instanceof DuplicateError) throw await slugTaken(config.project.slug);
        throw e;
      }
      await store.upsert("skill_configs", { project_id: id, schema_version: "1", config }, ["project_id"]);
      return detail(id);
    },

    async generate(id: string, { overwrite = false } = {}) {
      const current = await detail(id);
      assertConfig(current.config, false);
      const heads = generateHeads(current.config);
      const byPath = new Map(current.files.map((f) => [f.path, f]));
      const edited = current.files.filter((f) => splitFile(f.content).head !== splitFile(f.generated_content).head);
      if (edited.length && !overwrite) {
        throw new ApiError(409, "MANUAL_EDITS", "You edited generated text. Regenerating replaces those edits.", undefined, {
          files: edited.map((f) => ({ path: f.path, before: splitFile(f.content).head ?? f.content, after: heads[f.path] })),
        });
      }
      const next = packagePathsFor(current.config.project.builderType).map((path) => {
        const old = byPath.get(path);
        return { path, content: heads[path] + (old ? splitFile(old.content).tail : DEFAULT_TAIL), old };
      });
      if (next.every((f) => f.old && f.old.content === f.content && f.old.generated_content === f.content)) return current;
      await bump(id, current.project.revision);
      for (const f of next) await store.upsert("instruction_files", { project_id: id, path: f.path, content: f.content, generated_content: f.content }, ["project_id", "path"]);
      return detail(id);
    },

    async saveFile(id: string, path: string, content: unknown, expectedRevision: number) {
      if (typeof content !== "string" || content.length > MAX_FILE_CHARS) throw new ApiError(400, "VALIDATION_FAILED", "File content is missing or too large.");
      const current = await detail(id);
      if (!packagePathsFor(current.config.project.builderType).includes(path)) throw new ApiError(400, "BAD_PATH", "This file is not part of the package.");
      const file = current.files.find((f) => f.path === path);
      if (!file) throw new ApiError(404, "NOT_FOUND", "Generate the skill instructions first.");
      if (file.content === content && current.project.revision === expectedRevision) return current;
      await bump(id, expectedRevision);
      await store.update("instruction_files", { project_id: id, path }, { content });
      return detail(id);
    },

    async validate(id: string) {
      const current = await detail(id);
      if (!current.files.length) throw new ApiError(409, "NOT_GENERATED", "Generate the skill instructions first.");
      const findings = validatePackage(current.config, fileMap(current.files));
      const errors = countFailed(findings, "error");
      await store.insert("validation_reports", { project_id: id, revision: current.project.revision, errors, warnings: countFailed(findings, "warning"), findings });
      await store.update("skill_projects", { id, revision: current.project.revision }, { status: errors ? "draft" : "validated" });
      return detail(id);
    },

    async exportPackage(id: string, expectedRevision: number) {
      const current = await detail(id);
      const { project, report } = current;
      if (project.revision !== expectedRevision) throw new ApiError(409, "REVISION_CONFLICT", "This skill changed. Reload and validate again.");
      if (!report) throw new ApiError(409, "NOT_VALIDATED", "Validate the current revision before exporting.");
      if (current.stale) throw new ApiError(409, "STALE_FILES", "Settings changed after the files were generated. Regenerate, then validate.");
      const files = fileMap(current.files);
      if (countFailed(validatePackage(current.config, files), "error")) throw new ApiError(409, "HAS_ERRORS", "Fix all validation errors before exporting.");
      const zip = buildZip(files);
      if (zip.length > MAX_ZIP_BYTES) throw new ApiError(409, "TOO_LARGE", "The package is larger than 25 MB.");
      const snapshot = await store.insert<ExportRow>("export_snapshots", {
        project_id: id,
        report_id: report.id,
        revision: project.revision,
        version: project.version,
        files: describeFiles(files),
        zip_sha256: sha256(zip),
        zip_bytes: zip.length,
      });
      await store.insert("skill_snapshots", {
        project_id: id,
        revision: project.revision,
        version: project.version,
        label: `Exported v${project.version} (rev ${project.revision})`.slice(0, 120),
        source: "export",
        config: structuredClone(current.config),
        files: snapshotFilesOf(current.files),
      });
      await store.update("skill_projects", { id, revision: project.revision }, { status: "exported" });
      return snapshot;
    },

    async duplicateProject(id: string) {
      const current = await detail(id);
      const used = new Set((await store.list<ProjectRow>("skill_projects")).map((p) => p.slug));
      const slug = nextCopySlug(current.project.slug, used);
      const copySuffix = " (Copy)";
      const displayName = `${current.project.display_name.slice(0, 80 - copySuffix.length).trim()}${copySuffix}`;
      const config: SkillConfig = {
        ...structuredClone(current.config),
        project: { ...current.config.project, displayName, slug },
      };
      assertConfig(config, true);
      const created = await store.insert<ProjectRow>("skill_projects", { ...columns(config.project), status: "draft", revision: 1 });
      try {
        await store.upsert("skill_configs", { project_id: created.id, schema_version: "1", config }, ["project_id"]);
        for (const f of current.files) {
          await store.upsert("instruction_files", { project_id: created.id, path: f.path, content: f.content, generated_content: f.generated_content }, ["project_id", "path"]);
        }
      } catch (e) {
        await store.remove("skill_projects", { id: created.id });
        throw e;
      }
      return detail(created.id);
    },

    async setArchived(id: string, archived: boolean, expectedRevision: number) {
      await row(id);
      await bump(id, expectedRevision, { status: archived ? "archived" : "draft" });
      return detail(id);
    },

    async listSnapshots(id: string) {
      await row(id);
      const all = await store.list<SnapshotRow>("skill_snapshots", { project_id: id });
      return all.sort((a, b) => b.created_at.localeCompare(a.created_at) || b.revision - a.revision);
    },

    async createSnapshot(id: string, label?: unknown, source: SnapshotSource = "manual") {
      const current = await detail(id);
      const fallback = `v${current.project.version} · rev ${current.project.revision}`;
      const raw = typeof label === "string" ? label.trim() : "";
      const finalLabel = (raw || fallback).slice(0, 120);
      return store.insert<SnapshotRow>("skill_snapshots", {
        project_id: id,
        revision: current.project.revision,
        version: current.project.version,
        label: finalLabel,
        source,
        config: structuredClone(current.config),
        files: snapshotFilesOf(current.files),
      });
    },

    async restoreSnapshot(id: string, snapshotId: string, expectedRevision: number) {
      const current = await detail(id);
      if (current.project.revision !== expectedRevision) await bump(id, expectedRevision);
      const [target] = UUID.test(snapshotId) ? await store.list<SnapshotRow>("skill_snapshots", { id: snapshotId, project_id: id }) : [];
      if (!target) throw new ApiError(404, "NOT_FOUND", "Snapshot not found.");

      // Always record a pre-restore safety checkpoint before mutating the project.
      await store.insert("skill_snapshots", {
        project_id: id,
        revision: current.project.revision,
        version: current.project.version,
        label: `Pre-restore backup (rev ${current.project.revision})`.slice(0, 120),
        source: "pre-restore",
        config: structuredClone(current.config),
        files: snapshotFilesOf(current.files),
      });

      const restoredConfig = structuredClone(target.config);
      if (restoredConfig.project.slug !== current.project.slug) {
        const used = new Set((await store.list<ProjectRow>("skill_projects")).filter((p) => p.id !== id).map((p) => p.slug));
        if (used.has(restoredConfig.project.slug)) restoredConfig.project.slug = current.project.slug;
      }
      assertConfig(restoredConfig, true);
      try {
        await bump(id, expectedRevision, columns(restoredConfig.project));
      } catch (e) {
        if (e instanceof DuplicateError) throw await slugTaken(restoredConfig.project.slug);
        throw e;
      }
      await store.upsert("skill_configs", { project_id: id, schema_version: "1", config: restoredConfig }, ["project_id"]);

      const nextFiles = Array.isArray(target.files) ? target.files : [];
      const nextPaths = new Set(nextFiles.map((f) => f.path));
      for (const existing of current.files) {
        if (!nextPaths.has(existing.path)) await store.remove("instruction_files", { project_id: id, path: existing.path });
      }
      const allowedPaths = packagePathsFor(target.config.project.builderType);
      for (const f of nextFiles) {
        if (allowedPaths.includes(f.path)) {
          await store.upsert("instruction_files", { project_id: id, path: f.path, content: f.content, generated_content: f.generated_content }, ["project_id", "path"]);
        }
      }
      return detail(id);
    },

    async download(exportId: string) {
      const [snapshot] = UUID.test(exportId) ? await store.list<ExportRow>("export_snapshots", { id: exportId }) : [];
      if (!snapshot) throw new ApiError(404, "NOT_FOUND", "Export not found.");
      const zip = buildZip(Object.fromEntries(snapshot.files.map((f) => [f.path, f.content])));
      if (sha256(zip) !== snapshot.zip_sha256) throw new ApiError(500, "HASH_MISMATCH", "The package no longer matches its recorded hash.");
      const project = await row(snapshot.project_id);
      return { zip, filename: `${project.slug}-${snapshot.version}.zip` };
    },

    async saveDna(tokens: DesignDna, id?: string) {
      if (!isObject(tokens)) throw new ApiError(400, "VALIDATION_FAILED", "Design DNA is missing.");
      const { sourceDnaId: _a, sourceDnaVersion: _b, ...clean } = tokens;
      assertDna(clean);
      let dnaId = id;
      let version = 1;
      if (dnaId) {
        const existing = (await listDna()).find((d) => d.id === dnaId);
        if (!existing) throw new ApiError(404, "NOT_FOUND", "Design DNA not found.");
        if (existing.builtin) throw new ApiError(409, "BUILTIN", "Built-in presets cannot be changed. Duplicate it first.");
        version = existing.version + 1;
        await store.update("design_dna", { id: dnaId }, { name: clean.name });
      } else {
        dnaId = (await store.insert<{ id: string }>("design_dna", { name: clean.name, is_builtin: false })).id;
      }
      await store.insert("design_dna_versions", { dna_id: dnaId, version, tokens: clean });
      return (await listDna()).find((d) => d.id === dnaId)!;
    },

    async getAiSettings() {
      const [rowSettings] = await store.list<AiProviderSettingsRow>("ai_provider_settings", { id: "default" });
      const rawKeys = await store.list<AiProviderKeyRow>("ai_provider_keys");
      const settings: AiProviderSettingsRow = rowSettings ?? {
        id: "default",
        active_provider: "builtin",
        model: "heuristic-v1",
        default_variants: 2,
        max_requests_per_hour: 30,
      };
      return {
        settings,
        providers: listProviderStatuses(
          process.env,
          rawKeys.map((k) => ({ provider: k.provider, key_hint: k.key_hint })),
        ),
      };
    },

    async updateAiSettings(input: Record<string, unknown>) {
      const providerRaw = input.active_provider;
      const provider = typeof providerRaw === "string" && providerRaw in PROVIDER_CATALOG ? (providerRaw as AiProviderId) : null;
      if (!provider) throw new ApiError(400, "VALIDATION_FAILED", "Select a valid AI provider.");

      const allowedModels = PROVIDER_CATALOG[provider].models;
      const model = typeof input.model === "string" && input.model.trim() ? input.model.trim() : allowedModels[0];
      if (model.length > 80) throw new ApiError(400, "VALIDATION_FAILED", "Model name is too long.");

      const defaultVariants = Number(input.default_variants ?? 2);
      if (!Number.isInteger(defaultVariants) || defaultVariants < 1 || defaultVariants > 3) {
        throw new ApiError(400, "VALIDATION_FAILED", "Default variants must be between 1 and 3.");
      }
      const maxPerHour = Number(input.max_requests_per_hour ?? 30);
      if (!Number.isInteger(maxPerHour) || maxPerHour < 1 || maxPerHour > 500) {
        throw new ApiError(400, "VALIDATION_FAILED", "Max requests per hour must be between 1 and 500.");
      }

      const settings: AiProviderSettingsRow = {
        id: "default",
        active_provider: provider,
        model,
        default_variants: defaultVariants,
        max_requests_per_hour: maxPerHour,
      };
      await store.upsert("ai_provider_settings", settings, ["id"]);
      const rawKeys = await store.list<AiProviderKeyRow>("ai_provider_keys");
      return {
        settings,
        providers: listProviderStatuses(
          process.env,
          rawKeys.map((k) => ({ provider: k.provider, key_hint: k.key_hint })),
        ),
      };
    },

    async saveAiProviderKey(providerRaw: unknown, rawKey: unknown) {
      const external = new Set<string>(["gemini", "openai", "openrouter", "groq"]);
      if (typeof providerRaw !== "string" || !external.has(providerRaw)) {
        throw new ApiError(400, "VALIDATION_FAILED", "Choose an external AI provider (gemini, openai, openrouter, or groq).");
      }
      const clean = typeof rawKey === "string" ? rawKey.trim() : "";
      if (clean.length < 8 || clean.length > 512) {
        throw new ApiError(400, "VALIDATION_FAILED", "API key must be between 8 and 512 characters.");
      }
      const provider = providerRaw as AiExternalProviderId;
      await store.upsert(
        "ai_provider_keys",
        { provider, encrypted_key: encryptApiKey(clean), key_hint: maskApiKey(clean) },
        ["provider"],
      );
      const [rowSettings] = await store.list<AiProviderSettingsRow>("ai_provider_settings", { id: "default" });
      const rawKeys = await store.list<AiProviderKeyRow>("ai_provider_keys");
      const settings: AiProviderSettingsRow = rowSettings ?? {
        id: "default",
        active_provider: "builtin",
        model: "heuristic-v1",
        default_variants: 2,
        max_requests_per_hour: 30,
      };
      return {
        settings,
        providers: listProviderStatuses(
          process.env,
          rawKeys.map((k) => ({ provider: k.provider, key_hint: k.key_hint })),
        ),
      };
    },

    async deleteAiProviderKey(providerRaw: unknown) {
      const external = new Set<string>(["gemini", "openai", "openrouter", "groq"]);
      if (typeof providerRaw !== "string" || !external.has(providerRaw)) {
        throw new ApiError(400, "VALIDATION_FAILED", "Choose a valid external AI provider.");
      }
      await store.remove("ai_provider_keys", { provider: providerRaw });
      const [rowSettings] = await store.list<AiProviderSettingsRow>("ai_provider_settings", { id: "default" });
      const rawKeys = await store.list<AiProviderKeyRow>("ai_provider_keys");
      const settings: AiProviderSettingsRow = rowSettings ?? {
        id: "default",
        active_provider: "builtin",
        model: "heuristic-v1",
        default_variants: 2,
        max_requests_per_hour: 30,
      };
      return {
        settings,
        providers: listProviderStatuses(
          process.env,
          rawKeys.map((k) => ({ provider: k.provider, key_hint: k.key_hint })),
        ),
      };
    },

    async testAiProvider(input: Record<string, unknown>) {
      const [rowSettings] = await store.list<AiProviderSettingsRow>("ai_provider_settings", { id: "default" });
      const fallbackProvider = rowSettings?.active_provider ?? "builtin";
      const providerRaw = typeof input.provider === "string" ? input.provider : fallbackProvider;
      const provider = providerRaw in PROVIDER_CATALOG ? (providerRaw as AiProviderId) : null;
      if (!provider) throw new ApiError(400, "VALIDATION_FAILED", "Select a valid AI provider.");

      const model =
        typeof input.model === "string" && input.model.trim()
          ? input.model.trim().slice(0, 80)
          : rowSettings && rowSettings.active_provider === provider
            ? rowSettings.model
            : PROVIDER_CATALOG[provider].models[0];

      let apiKeyOverride: string | undefined;
      if (provider !== "builtin") {
        const [storedKey] = await store.list<AiProviderKeyRow>("ai_provider_keys", { provider });
        if (storedKey) apiKeyOverride = decryptApiKey(storedKey.encrypted_key);
      }
      return testProviderConnection({ provider, model, apiKeyOverride });
    },

    async listAiProposals(projectId: string) {
      await row(projectId);
      const all = await store.list<AiProposalRow>("ai_proposals", { project_id: projectId });
      return all.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async generateAiProposal(projectId: string, input: Record<string, unknown>) {
      const current = await detail(projectId);
      const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
      if (!prompt || prompt.length > 2000) {
        throw new ApiError(400, "VALIDATION_FAILED", "Enter a prompt between 1 and 2,000 characters.");
      }

      const [stored] = await store.list<AiProviderSettingsRow>("ai_provider_settings", { id: "default" });
      const settings: AiProviderSettingsRow = stored ?? {
        id: "default",
        active_provider: "builtin",
        model: "heuristic-v1",
        default_variants: 2,
        max_requests_per_hour: 30,
      };

      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      const recent = (await store.list<AiProposalRow>("ai_proposals", { project_id: projectId })).filter(
        (p) => new Date(p.created_at).getTime() >= oneHourAgo,
      );
      if (recent.length >= settings.max_requests_per_hour) {
        throw new ApiError(429, "RATE_LIMITED", `Rate limit reached (${settings.max_requests_per_hour} AI requests per hour).`);
      }

      const rawCount = Number(input.variantCount ?? settings.default_variants);
      const variantCount = Number.isInteger(rawCount) ? Math.min(3, Math.max(1, rawCount)) : settings.default_variants;
      const hasImage = Boolean(input.imageBase64);
      const image = hasImage ? validateImageReference(input.imageBase64, input.imageMime, input.dominantHex) : undefined;
      const mode: AiProposalMode = input.mode === "refine" ? "refine" : image ? "image" : "generate";

      let apiKeyOverride: string | undefined;
      if (settings.active_provider !== "builtin") {
        const [storedKey] = await store.list<AiProviderKeyRow>("ai_provider_keys", { provider: settings.active_provider });
        if (storedKey) apiKeyOverride = decryptApiKey(storedKey.encrypted_key);
      }

      const variants = await generateAiVariants({
        provider: settings.active_provider,
        model: settings.model,
        prompt,
        currentConfig: current.config,
        variantCount,
        image,
        apiKeyOverride,
      });

      for (const [idx, variant] of variants.entries()) {
        const merged = mergeVariantPatch(current.config, variant.patch);
        const errs = configErrors(merged, { draft: true });
        if (errs.length) {
          throw new ApiError(502, "AI_INVALID_OUTPUT", `AI variant ${idx + 1} failed schema validation (${errs[0].path}: ${errs[0].message}).`);
        }
      }

      return store.insert<AiProposalRow>("ai_proposals", {
        project_id: projectId,
        mode,
        provider: settings.active_provider,
        model: settings.model,
        prompt,
        image_meta: image ? image.meta : null,
        variants,
        status: "pending",
        applied_variant_index: null,
      });
    },

    async applyAiProposal(projectId: string, proposalId: string, variantIndex: number, expectedRevision: number) {
      const current = await detail(projectId);
      if (current.project.revision !== expectedRevision) await bump(projectId, expectedRevision);
      const [proposal] = UUID.test(proposalId)
        ? await store.list<AiProposalRow>("ai_proposals", { id: proposalId, project_id: projectId })
        : [];
      if (!proposal) throw new ApiError(404, "NOT_FOUND", "AI proposal not found.");
      if (proposal.status !== "pending") throw new ApiError(409, "ALREADY_RESOLVED", "This proposal has already been resolved.");
      if (!Number.isInteger(variantIndex) || variantIndex < 0 || variantIndex >= proposal.variants.length) {
        throw new ApiError(400, "VALIDATION_FAILED", "Choose a valid proposal variant.");
      }

      const nextConfig = mergeVariantPatch(current.config, proposal.variants[variantIndex].patch);
      assertConfig(nextConfig, true);

      await store.insert("skill_snapshots", {
        project_id: projectId,
        revision: current.project.revision,
        version: current.project.version,
        label: `Pre-AI apply backup (rev ${current.project.revision})`.slice(0, 120),
        source: "pre-restore",
        config: structuredClone(current.config),
        files: snapshotFilesOf(current.files),
      });

      await bump(projectId, expectedRevision, columns(nextConfig.project));
      await store.upsert("skill_configs", { project_id: projectId, schema_version: "1", config: nextConfig }, ["project_id"]);
      await store.update("ai_proposals", { id: proposalId, project_id: projectId }, { status: "approved", applied_variant_index: variantIndex });
      return detail(projectId);
    },

    async rejectAiProposal(projectId: string, proposalId: string) {
      await row(projectId);
      const [proposal] = UUID.test(proposalId)
        ? await store.list<AiProposalRow>("ai_proposals", { id: proposalId, project_id: projectId })
        : [];
      if (!proposal) throw new ApiError(404, "NOT_FOUND", "AI proposal not found.");
      const [updated] = await store.update<AiProposalRow>("ai_proposals", { id: proposalId, project_id: projectId }, { status: "rejected" });
      return updated ?? { ...proposal, status: "rejected" };
    },

    snapshotOf,
  };
}
