import { strFromU8, unzipSync } from "fflate";
import { ALL_CATEGORIES, ALL_PACKAGE_PATHS, END_MARK, SKILL_PATH, slugify, TESTING_CATEGORIES } from "./constants";
import { ApiError } from "./errors";
import { DEFAULT_TAIL, splitFile } from "./generator";
import type { BuilderType } from "./types";
import { readFrontmatter } from "./validator";

export const MAX_IMPORT_ZIP_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_UNZIPPED_BYTES = 4 * 1024 * 1024;
export const MAX_IMPORT_FILE_CHARS = 200_000;

export type ImportInput = {
  mode?: unknown;
  content?: unknown;
  zipBase64?: unknown;
  displayName?: unknown;
  slug?: unknown;
  category?: unknown;
};

export type ParsedImport = {
  displayName: string;
  slug: string;
  explicitSlug: boolean;
  description: string;
  category: string;
  version: string;
  builderType: BuilderType;
  tails: Record<string, string>;
  importedFiles: string[];
};

const VALID_CATEGORIES = new Set(ALL_CATEGORIES.map(([v]) => v));
const TESTING_CATEGORY_SET = new Set(TESTING_CATEGORIES.map(([v]) => v));
const SAFE_PATHS = new Set<string>(ALL_PACKAGE_PATHS);

function titleFromSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ")
    .slice(0, 80) || "Imported Skill";
}

function extractTail(content: string, isSkillMd: boolean): string {
  if (content.includes(END_MARK)) return splitFile(content).tail;
  let body = content;
  if (isSkillMd) {
    body = content.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  }
  const trimmed = body.trim();
  if (!trimmed) return DEFAULT_TAIL;
  if (/^##\s+Custom instructions\b/im.test(trimmed)) {
    const idx = trimmed.search(/^##\s+Custom instructions\b/im);
    return `\n\n${trimmed.slice(idx)}\n`;
  }
  return `\n\n## Custom instructions\n\n${trimmed}\n`;
}

function hasUnsafeSegment(rawPath: string): boolean {
  if (!rawPath || rawPath.includes("\0") || rawPath.includes("\\") || rawPath.startsWith("/")) return true;
  if (rawPath.split("/").some((seg) => seg === ".." || seg === ".")) return true;
  return false;
}

function readZipFiles(zipBase64: unknown): Record<string, string> {
  if (typeof zipBase64 !== "string" || !zipBase64.trim()) {
    throw new ApiError(400, "VALIDATION_FAILED", "Upload a .zip package to import.");
  }
  const cleanB64 = zipBase64.replace(/^data:[^;]+;base64,/, "").trim();
  const buf = Buffer.from(cleanB64, "base64");
  if (!buf.length) throw new ApiError(400, "BAD_IMPORT", "The uploaded ZIP archive is empty or invalid base64.");
  if (buf.length > MAX_IMPORT_ZIP_BYTES) {
    throw new ApiError(400, "TOO_LARGE", "The ZIP archive exceeds the 2 MB import limit.");
  }

  let unzipped: Record<string, Uint8Array>;
  try {
    unzipped = unzipSync(new Uint8Array(buf));
  } catch {
    throw new ApiError(400, "BAD_IMPORT", "Could not read the uploaded ZIP archive.");
  }

  const rawEntries: [string, Uint8Array][] = [];
  let totalBytes = 0;
  for (const [rawName, bytes] of Object.entries(unzipped)) {
    if (rawName.endsWith("/")) continue;
    if (rawName.startsWith("__MACOSX/") || rawName.endsWith("/.DS_Store") || rawName === ".DS_Store") continue;
    if (hasUnsafeSegment(rawName)) {
      throw new ApiError(400, "UNSAFE_PATH", `Unsafe path in ZIP archive: "${rawName}".`);
    }
    totalBytes += bytes.byteLength;
    if (totalBytes > MAX_IMPORT_UNZIPPED_BYTES) {
      throw new ApiError(400, "TOO_LARGE", "The uncompressed ZIP contents exceed the 4 MB safety limit.");
    }
    rawEntries.push([rawName, bytes]);
  }

  if (!rawEntries.length) throw new ApiError(400, "BAD_IMPORT", "The ZIP archive contains no files.");

  // Allow either flat root (SKILL.md) or a single consistent top-level folder (<dir>/SKILL.md), never stripping `references/`.
  const firstSegments = rawEntries.map(([name]) => (name.includes("/") ? name.split("/")[0] : ""));
  const hasRootSkill = rawEntries.some(([name]) => name === SKILL_PATH);
  const commonPrefix =
    !hasRootSkill && firstSegments[0] && firstSegments[0] !== "references" && firstSegments.every((s) => s === firstSegments[0])
      ? `${firstSegments[0]}/`
      : "";

  const out: Record<string, string> = {};
  for (const [rawName, bytes] of rawEntries) {
    const normalized = commonPrefix ? rawName.slice(commonPrefix.length) : rawName;
    if (!SAFE_PATHS.has(normalized)) {
      throw new ApiError(400, "UNSAFE_PATH", `File "${normalized}" is outside the allowed skill package layout.`);
    }
    const text = strFromU8(bytes);
    if (text.length > MAX_IMPORT_FILE_CHARS) {
      throw new ApiError(400, "TOO_LARGE", `File "${normalized}" exceeds the maximum allowed text size.`);
    }
    out[normalized] = text;
  }

  if (!(SKILL_PATH in out)) {
    throw new ApiError(400, "BAD_IMPORT", "The ZIP archive must contain SKILL.md at the package root.");
  }
  return out;
}

export function parseSkillImport(input: ImportInput): ParsedImport {
  const mode = input.mode === "zip" ? "zip" : input.mode === "markdown" ? "markdown" : null;
  if (!mode) throw new ApiError(400, "VALIDATION_FAILED", "Choose import mode: `markdown` or `zip`.");

  let files: Record<string, string>;
  if (mode === "markdown") {
    if (typeof input.content !== "string" || !input.content.trim()) {
      throw new ApiError(400, "VALIDATION_FAILED", "Paste or upload SKILL.md content.");
    }
    if (input.content.length > MAX_IMPORT_FILE_CHARS) {
      throw new ApiError(400, "TOO_LARGE", "SKILL.md exceeds the maximum allowed text size.");
    }
    files = { [SKILL_PATH]: input.content };
  } else {
    files = readZipFiles(input.zipBase64);
  }

  const skillText = files[SKILL_PATH];
  const fm = readFrontmatter(skillText);
  if (!fm) {
    throw new ApiError(400, "BAD_IMPORT", "SKILL.md must begin with valid YAML frontmatter delimited by ---.");
  }

  const rawOverrideSlug = typeof input.slug === "string" ? input.slug.trim() : "";
  const explicitSlug = Boolean(rawOverrideSlug);
  const fmName = typeof fm.name === "string" ? fm.name.trim() : "";
  const slug = explicitSlug ? rawOverrideSlug : slugify(fmName || (typeof input.displayName === "string" ? input.displayName : "") || "imported-skill");
  if (!slug || slug.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new ApiError(400, "VALIDATION_FAILED", "Skill slug must use lowercase letters, numbers, and single hyphens.", [{ path: "slug", message: "invalid slug format" }]);
  }

  const fmDesc = typeof fm.description === "string" ? fm.description.trim() : "";
  if (!fmDesc) {
    throw new ApiError(400, "BAD_IMPORT", "SKILL.md frontmatter must include a non-empty `description`.");
  }
  const description = fmDesc.slice(0, 1024);

  const overrideName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const displayName = (overrideName || titleFromSlug(slug)).slice(0, 80);

  const overrideCat = typeof input.category === "string" ? input.category.trim() : "";
  const category = VALID_CATEGORIES.has(overrideCat) ? overrideCat : "other";

  const fmMeta = fm.metadata && typeof fm.metadata === "object" && !Array.isArray(fm.metadata) ? (fm.metadata as Record<string, unknown>) : undefined;
  const fmVer = typeof fmMeta?.version === "string" ? fmMeta.version.trim() : "";
  const version = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(fmVer) ? fmVer : "1.0.0";

  const builderType: BuilderType =
    "references/test-strategy.md" in files || TESTING_CATEGORY_SET.has(category) ? "testing" : "frontend";

  const tails: Record<string, string> = {};
  for (const path of ALL_PACKAGE_PATHS) {
    if (path in files) tails[path] = extractTail(files[path], path === SKILL_PATH);
  }

  return {
    displayName,
    slug,
    explicitSlug,
    description,
    category,
    version,
    builderType,
    tails,
    importedFiles: Object.keys(files),
  };
}
