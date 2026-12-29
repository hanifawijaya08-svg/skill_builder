"use client";
import { api, type RequestError } from "./client";
import type { ProjectDetail } from "./types";

export type RegenerateDiffFile = { path: string; before: string; after: string };
export type RegenerateResult =
  | { status: "ok"; detail: ProjectDetail }
  | { status: "conflict"; message: string; files: RegenerateDiffFile[] };

/** Requests generation and returns a structured conflict payload when manual edits exist in generated blocks. */
export async function requestRegenerate(id: string, overwrite = false): Promise<RegenerateResult> {
  try {
    const detail = await api<ProjectDetail>(`/api/skills/${id}/generate`, "POST", { overwrite });
    return { status: "ok", detail };
  } catch (e) {
    const err = e as RequestError;
    if (err.code !== "MANUAL_EDITS") throw err;
    const files = (err.data as { files?: RegenerateDiffFile[] } | undefined)?.files ?? [];
    return { status: "conflict", message: err.message, files };
  }
}
