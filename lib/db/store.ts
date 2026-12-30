export type Row = Record<string, unknown>;
export type Table =
  | "skill_projects"
  | "skill_configs"
  | "design_dna"
  | "design_dna_versions"
  | "instruction_files"
  | "validation_reports"
  | "export_snapshots"
  | "skill_snapshots"
  | "ai_provider_settings"
  | "ai_proposals"
  | "ai_provider_keys";

export interface Store {
  list<T>(table: Table, match?: Row): Promise<T[]>;
  insert<T>(table: Table, row: Row): Promise<T>;
  update<T>(table: Table, match: Row, patch: Row): Promise<T[]>;
  upsert(table: Table, row: Row, keys: string[]): Promise<void>;
  remove(table: Table, match: Row): Promise<void>;
}

export class DuplicateError extends Error {}
