export type Colors = { canvas: string; surface: string; primary: string; onPrimary: string; secondary: string; text: string };
export type DesignDna = {
  name: string;
  sourceDnaId?: string;
  sourceDnaVersion?: number;
  colors: Colors;
  typography: { fontFamily: string; monoFontFamily: string; baseSize: number; headingWeight: number };
  spacing: { baseUnit: number; scale: number[] };
  radius: { sm: number; default: number; lg: number };
  shadow: { style: "none" | "low" | "medium" };
  density: "compact" | "balanced" | "comfortable";
  motion?: { duration?: number; easing?: string };
};
export type Rules = {
  stack: string[];
  guardrails: string[];
  components: string[];
  workflow: string[];
  accessibility: { level: "WCAG 2.2 AA"; rules: string[] };
};
export type ProjectMeta = {
  displayName: string;
  slug: string;
  description: string;
  category: string;
  tags?: string[];
  version: string;
  targetAgent: "antigravity";
  builderMode: "guided";
  startMode: "blank" | "preset";
};
export type SkillConfig = { schemaVersion: "1"; project: ProjectMeta; designDna: DesignDna; rules: Rules };
export type FileMap = Record<string, string>;
export type Finding = {
  ruleId: string;
  title: string;
  severity: "error" | "warning";
  passed: boolean;
  message: string;
  fix: string;
  file?: string;
  line?: number;
};
export type Report = { id: string; revision: number; errors: number; warnings: number; findings: Finding[]; created_at: string };
export type ProjectRow = {
  id: string;
  display_name: string;
  slug: string;
  description: string;
  category: string;
  tags: string[];
  version: string;
  status: "draft" | "validated" | "exported" | "archived";
  revision: number;
  created_at: string;
  updated_at: string;
};
export type FileRow = { project_id: string; path: string; generated_content: string; content: string; updated_at: string };
export type ExportRow = {
  id: string;
  project_id: string;
  report_id: string;
  revision: number;
  version: string;
  files: { path: string; content: string; sha256: string; bytes: number }[];
  zip_sha256: string;
  zip_bytes: number;
  created_at: string;
};
export type ProjectDetail = {
  project: ProjectRow;
  config: SkillConfig;
  files: FileRow[];
  report: Report | null;
  stale: boolean;
  lastExport: Omit<ExportRow, "files"> | null;
};
export type DnaEntry = { id: string; builtin: boolean; version: number; description: string; tokens: DesignDna };
