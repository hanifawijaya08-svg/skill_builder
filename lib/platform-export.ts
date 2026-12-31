import { END_MARK, packagePathsFor, SKILL_PATH, START_MARK } from "./constants";
import type { FileRow, SkillConfig } from "./types";

export type ExportPlatformId = "antigravity" | "chatgpt" | "claude" | "codex" | "copilot";

export type ExportPlatformInfo = {
  id: ExportPlatformId;
  label: string;
  recommendedFormat: "zip" | "markdown";
  summary: string;
  filename: (slug: string) => string;
  installSteps: (slug: string) => string[];
  honestNote: string;
};

export const EXPORT_PLATFORMS: ExportPlatformInfo[] = [
  {
    id: "antigravity",
    label: "Google Antigravity",
    recommendedFormat: "zip",
    summary: "Agent Skills ZIP folder with SKILL.md and 3 reference files.",
    filename: (slug) => `${slug}-antigravity.md`,
    installSteps: (slug) => [
      `Extract the Skill ZIP into <workspace-root>/.agents/skills/${slug}/`,
      "Confirm SKILL.md sits directly inside that folder.",
      `Invoke /${slug} or describe a task that matches the skill description.`,
    ],
    honestNote: "Format follows the Agent Skills layout for Google Antigravity. Test with a real prompt after installing.",
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    recommendedFormat: "markdown",
    summary: "Single Combined Markdown file for chat attachment or Project Instructions.",
    filename: (slug) => `${slug}-chatgpt.md`,
    installSteps: () => [
      "Download the Combined Markdown file (or click Copy Combined Markdown).",
      "Attach the .md file to your ChatGPT conversation, or paste it into Project / Custom Instructions.",
      "Ask ChatGPT to follow these rules when building or reviewing your target page.",
    ],
    honestNote: "Prepared as a single Markdown attachment for ChatGPT. Test the generated output directly in ChatGPT.",
  },
  {
    id: "claude",
    label: "Claude / Claude Code",
    recommendedFormat: "zip",
    summary: "Agent Skills ZIP for .claude/skills/ or Combined Markdown for Claude Projects / CLAUDE.md.",
    filename: (slug) => `CLAUDE-${slug}.md`,
    installSteps: (slug) => [
      `For Claude Code skills: extract the ZIP into .claude/skills/${slug}/`,
      "For Claude Projects or single-file instructions: attach or paste the Combined Markdown file (e.g. into CLAUDE.md).",
      "Run one real task to verify Claude follows your tokens and rules.",
    ],
    honestNote: "Format prepared for Claude / Claude Code. Runtime behavior is not tested automatically by this app.",
  },
  {
    id: "codex",
    label: "OpenAI Codex",
    recommendedFormat: "zip",
    summary: "Agent Skills ZIP for .agents/skills/ or Combined Markdown for AGENTS.md.",
    filename: (slug) => `AGENTS-${slug}.md`,
    installSteps: (slug) => [
      `For Codex skills: extract the ZIP into .agents/skills/${slug}/`,
      "For repository instructions: append or paste the Combined Markdown file into AGENTS.md.",
      "Verify with a real coding task inside Codex.",
    ],
    honestNote: "Format prepared for OpenAI Codex. Always confirm behavior with a real prompt in Codex.",
  },
  {
    id: "copilot",
    label: "GitHub Copilot / Cursor",
    recommendedFormat: "markdown",
    summary: "Single Combined Markdown file ready for repository instructions.",
    filename: (slug) => `${slug}-copilot-instructions.md`,
    installSteps: () => [
      "Download or copy the Combined Markdown file.",
      "Save it as .github/copilot-instructions.md (Copilot) or inside .cursor/rules/ (Cursor).",
      "Run one real prompt to confirm rules are applied to generated code.",
    ],
    honestNote: "Prepared as a single Markdown instruction file. Test directly in Copilot or Cursor before relying on it.",
  },
];

function stripPackageMarkers(raw: string, isSkillMd: boolean): string {
  let text = raw;
  if (isSkillMd) {
    text = text.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  }
  return text.replaceAll(START_MARK, "").replaceAll(END_MARK, "").trim();
}

export function buildCombinedMarkdown(
  config: SkillConfig,
  files: Pick<FileRow, "path" | "content">[],
  platformId: ExportPlatformId,
): { filename: string; content: string } {
  const platform = EXPORT_PLATFORMS.find((p) => p.id === platformId) ?? EXPORT_PLATFORMS[0];
  const byPath = new Map(files.map((f) => [f.path, f.content]));
  const orderedPaths = packagePathsFor(config.project.builderType);

  const header = [
    `# ${config.project.displayName} (${platform.label} Combined Skill)`,
    "",
    `> **Skill slug:** \`${config.project.slug}\` · **Version:** \`${config.project.version}\` · **Standard:** Agent Skills`,
    `> **Target platform:** ${platform.label} — ${platform.honestNote}`,
    "",
    config.project.description.trim(),
  ].join("\n");

  const sections: string[] = [];
  for (const path of orderedPaths) {
    const raw = byPath.get(path);
    if (!raw) continue;
    const cleaned = stripPackageMarkers(raw, path === SKILL_PATH);
    if (!cleaned) continue;
    sections.push(`<!-- source: ${path} -->\n\n${cleaned}`);
  }

  return {
    filename: platform.filename(config.project.slug),
    content: `${[header, ...sections].join("\n\n---\n\n")}\n`,
  };
}
