import type { SkillConfig } from "../types";

export type DiffItem = { path: string; before: string; after: string };

const COMPARED_SECTIONS = ["designDna", "layout", "components", "responsive", "authUi", "motion", "embeds"] as const;

function flatten(value: unknown, prefix: string, out: Record<string, string>) {
  if (value === undefined) return;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    out[prefix] = Array.isArray(value) ? JSON.stringify(value) : String(value);
    return;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj).sort()) {
    flatten(obj[key], prefix ? `${prefix}.${key}` : key, out);
  }
}

export function diffSkillConfigs(before: SkillConfig, after: SkillConfig): DiffItem[] {
  const left: Record<string, string> = {};
  const right: Record<string, string> = {};
  for (const sec of COMPARED_SECTIONS) {
    if (before[sec] !== undefined) flatten(before[sec], sec, left);
    if (after[sec] !== undefined) flatten(after[sec], sec, right);
  }
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
  const diffs: DiffItem[] = [];
  for (const path of keys) {
    const b = left[path] ?? "(unset)";
    const a = right[path] ?? "(unset)";
    if (b !== a) diffs.push({ path, before: b, after: a });
  }
  return diffs;
}
