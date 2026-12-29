import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { DuplicateError, type Row, type Store, type Table } from "./store";

/** JSON-file store for trying the app without Supabase. One process only. */
export function localStore(file?: string): Store {
  const data: Record<string, Row[]> = file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const rows = (t: Table) => (data[t] ??= []);
  const matches = (row: Row, match: Row) => Object.entries(match).every(([k, v]) => row[k] === v);
  const copy = <T,>(x: unknown) => structuredClone(x) as T;
  const save = () => {
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(`${file}.tmp`, JSON.stringify(data));
    renameSync(`${file}.tmp`, file);
  };
  const assertUniqueSlug = (row: Row) => {
    if (rows("skill_projects").some((r) => r.slug === row.slug && r.id !== row.id)) throw new DuplicateError("slug");
  };
  const stamp = () => new Date().toISOString();

  return {
    async list<T>(t: Table, match: Row = {}) {
      return copy<T[]>(rows(t).filter((r) => matches(r, match)));
    },
    async insert<T>(t: Table, row: Row) {
      const full = { ...(t === "design_dna_versions" ? {} : { id: randomUUID() }), created_at: stamp(), updated_at: stamp(), ...copy<Row>(row) };
      if (t === "skill_projects") assertUniqueSlug(full);
      rows(t).push(full);
      save();
      return copy<T>(full);
    },
    async update<T>(t: Table, match: Row, patch: Row) {
      const hit = rows(t).filter((r) => matches(r, match));
      for (const r of hit) {
        if (t === "skill_projects") assertUniqueSlug({ ...r, ...patch });
        Object.assign(r, copy<Row>(patch), { updated_at: stamp() });
      }
      save();
      return copy<T[]>(hit);
    },
    async upsert(t: Table, row: Row, keys: string[]) {
      const match = Object.fromEntries(keys.map((k) => [k, row[k]]));
      const found = rows(t).find((r) => matches(r, match));
      if (found) Object.assign(found, copy<Row>(row), { updated_at: stamp() });
      else rows(t).push({ created_at: stamp(), updated_at: stamp(), ...copy<Row>(row) });
      save();
    },
    async remove(t: Table, match: Row) {
      data[t] = rows(t).filter((r) => !matches(r, match));
      save();
    },
  };
}
