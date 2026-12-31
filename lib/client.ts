"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldError } from "./schema";
import type { ProjectDetail, SkillConfig } from "./types";

export class RequestError extends Error {
  constructor(public code: string, message: string, public fields: FieldError[] = [], public data?: unknown) {
    super(message);
  }
}

export async function api<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, { method, cache: "no-store", headers: method === "GET" ? {} : { "content-type": "application/json" }, body: method === "GET" ? undefined : JSON.stringify(body ?? {}) }).catch(() => null);
  if (!res) throw new RequestError("OFFLINE", "Cannot reach the server.");
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(json?.error?.code ?? "ERROR", json?.error?.message ?? "Request failed.", json?.error?.fields, json?.error?.data);
  return json as T;
}

export function useLoad<T>(url: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    setError(undefined);
    api<T>(url).then(setData, (e: Error) => setError(e.message));
  }, [url]);
  useEffect(reload, [reload]);
  return { data, error, reload, setData };
}

export type SaveStatus = "saved" | "unsaved" | "saving" | "failed";

/** A skill project with debounced autosave. Saves run one at a time so they never conflict with each other. */
export function useProject(id: string) {
  const [detail, setDetail] = useState<ProjectDetail>();
  const [config, setConfig] = useState<SkillConfig>();
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<RequestError>();
  const state = useRef({ revision: 0, config: undefined as SkillConfig | undefined, version: 0, savedVersion: 0, queue: Promise.resolve(), timer: 0 });

  const accept = useCallback((d: ProjectDetail) => {
    Object.assign(state.current, { revision: d.project.revision, config: d.config, savedVersion: state.current.version });
    setDetail(d);
    setConfig(d.config);
    setStatus("saved");
    setError(undefined);
  }, []);

  const load = useCallback(() => {
    setError(undefined);
    api<ProjectDetail>(`/api/skills/${id}`).then(accept, setError);
  }, [id, accept]);
  useEffect(load, [load]);

  /** Saves pending changes now. Resolves false when the save failed. */
  const flush = useCallback(async () => {
    const s = state.current;
    window.clearTimeout(s.timer);
    let ok = true;
    s.queue = s.queue.then(async () => {
      if (s.version === s.savedVersion || !s.config) return;
      const version = s.version;
      setStatus("saving");
      try {
        const { project, designDna, rules, layout, components, responsive, authUi, motion, embeds, testing } = s.config;
        const payload = {
          expectedRevision: s.revision,
          project,
          designDna,
          rules,
          ...(layout !== undefined ? { layout } : {}),
          ...(components !== undefined ? { components } : {}),
          ...(responsive !== undefined ? { responsive } : {}),
          ...(authUi !== undefined ? { authUi } : {}),
          ...(motion !== undefined ? { motion } : {}),
          ...(embeds !== undefined ? { embeds } : {}),
          ...(testing !== undefined ? { testing } : {}),
        };
        const d = await api<ProjectDetail>(`/api/skills/${id}`, "PATCH", payload);
        s.revision = d.project.revision;
        s.savedVersion = version;
        setDetail(d);
        setError(undefined);
        setStatus(s.version === version ? "saved" : "unsaved");
      } catch (e) {
        ok = false;
        setError(e as RequestError);
        setStatus("failed");
      }
    });
    await s.queue;
    return ok;
  }, [id]);

  const change = useCallback((update: (c: SkillConfig) => SkillConfig) => {
    const s = state.current;
    if (!s.config) return;
    s.config = update(s.config);
    s.version++;
    setConfig(s.config);
    setStatus("unsaved");
    window.clearTimeout(s.timer);
    s.timer = window.setTimeout(flush, 1200);
  }, [flush]);

  useEffect(() => () => void flush(), [flush]);
  useUnsavedWarning(status !== "saved");

  return { detail, config, status, error, change, flush, load, accept };
}

export function useUnsavedWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
