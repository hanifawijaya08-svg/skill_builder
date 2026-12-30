import { createClient, type SupabaseClientOptions } from "@supabase/supabase-js";
import { DuplicateError, type Row, type Store, type Table } from "./store";

export function supabaseStore(url: string, serviceKey: string, options: SupabaseClientOptions<"public"> = {}): Store {
  const db = createClient(url, serviceKey, { ...options, auth: { persistSession: false, autoRefreshToken: false } });
  const unwrap = <T,>({ data, error }: { data: unknown; error: { code?: string; message: string } | null }) => {
    if (error?.code === "23505") throw new DuplicateError(error.message);
    if (error) throw new Error(`Database: ${error.message}`);
    return data as T;
  };
  const now = () => new Date().toISOString();
  const HAS_UPDATED_AT: Table[] = ["skill_projects", "skill_configs", "instruction_files", "ai_provider_settings", "ai_provider_keys"];

  return {
    async list<T>(t: Table, match: Row = {}) {
      return unwrap<T[]>(await db.from(t).select("*").match(match));
    },
    async insert<T>(t: Table, row: Row) {
      return unwrap<T>(await db.from(t).insert(row).select("*").single());
    },
    async update<T>(t: Table, match: Row, patch: Row) {
      const stamped = HAS_UPDATED_AT.includes(t) ? { ...patch, updated_at: now() } : patch;
      return unwrap<T[]>(await db.from(t).update(stamped).match(match).select("*"));
    },
    async upsert(t: Table, row: Row, keys: string[]) {
      const stamped = HAS_UPDATED_AT.includes(t) ? { ...row, updated_at: now() } : row;
      unwrap(await db.from(t).upsert(stamped, { onConflict: keys.join(",") }));
    },
    async remove(t: Table, match: Row) {
      unwrap(await db.from(t).delete().match(match));
    },
  };
}
