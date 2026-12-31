"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { unzipSync } from "fflate";
import { Alert, Badge, Field, PageHeader } from "@/components/ui";
import { api } from "@/lib/client";
import { ALL_CATEGORIES, ALL_PACKAGE_PATHS } from "@/lib/constants";
import type { ProjectDetail } from "@/lib/types";

const MAX_ZIP_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMPORT_SET = new Set<string>(ALL_PACKAGE_PATHS);

type ZipPreviewItem = { path: string; status: "accepted" | "rejected"; reason?: string };

function inspectZipPreview(bytes: Uint8Array): ZipPreviewItem[] {
  try {
    const entries = unzipSync(bytes);
    const names = Object.keys(entries).filter((n) => !n.endsWith("/") && !n.startsWith("__MACOSX/") && !n.endsWith("/.DS_Store") && n !== ".DS_Store");
    const firstSegments = names.map((n) => n.split("/")[0]);
    const hasWrapper =
      names.length > 0 &&
      firstSegments.every((seg) => seg === firstSegments[0]) &&
      names.every((n) => n.includes("/")) &&
      firstSegments[0] !== "references";

    return names.map((raw) => {
      if (raw.includes("\\") || raw.startsWith("/") || raw.split("/").some((s) => s === ".." || s === ".")) {
        return { path: raw, status: "rejected", reason: "Unsafe path traversal segment" };
      }
      const normalized = hasWrapper ? raw.slice(firstSegments[0].length + 1) : raw;
      if (ALLOWED_IMPORT_SET.has(normalized)) {
        return { path: normalized, status: "accepted" };
      }
      return { path: normalized, status: "rejected", reason: "Outside allowed skill file layout" };
    });
  } catch {
    return [{ path: "(archive)", status: "rejected", reason: "Could not inspect ZIP archive" }];
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export default function ImportSkillPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"markdown" | "zip">("markdown");
  const [content, setContent] = useState("");
  const [zipBase64, setZipBase64] = useState("");
  const [zipName, setZipName] = useState("");
  const [zipPreview, setZipPreview] = useState<ZipPreviewItem[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("other");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function onMarkdownFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(undefined);
    const text = await file.text();
    setContent(text);
  }

  async function onZipFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(undefined);
    if (file.size > MAX_ZIP_BYTES) {
      setZipBase64("");
      setZipName("");
      setZipPreview([]);
      setError("The ZIP archive exceeds the 2 MB import limit.");
      return;
    }
    const buf = new Uint8Array(await file.arrayBuffer());
    setZipBase64(bytesToBase64(buf));
    setZipName(file.name);
    setZipPreview(inspectZipPreview(buf));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const payload =
        mode === "markdown"
          ? { mode: "markdown", content, displayName, slug, category }
          : { mode: "zip", zipBase64, displayName, slug, category };
      const res = await api<{ detail: ProjectDetail; importedFiles: string[] }>("/api/skills/import", "POST", payload);
      router.push(`/skills/${res.detail.project.id}/instructions`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Import Skill" description="Import an existing SKILL.md or skill ZIP package (≤ 2 MB) while preserving custom instructions.">
        <Link className="btn btn-secondary" href="/templates">Browse Templates</Link>
        <Link className="btn btn-secondary" href="/skills">Back to My Skills</Link>
      </PageHeader>

      {error && <Alert>{error}</Alert>}

      <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-3">
        <section className="card flex flex-col gap-4 lg:col-span-2">
          <div role="tablist" aria-label="Import format" className="flex flex-wrap gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "markdown"}
              className={`btn ${mode === "markdown" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => { setMode("markdown"); setError(undefined); }}
            >
              Paste or Upload SKILL.md
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "zip"}
              className={`btn ${mode === "zip" ? "btn-primary" : "btn-secondary"}`}
              onClick={() => { setMode("zip"); setError(undefined); }}
            >
              Upload ZIP Package (≤ 2 MB)
            </button>
          </div>

          {mode === "markdown" ? (
            <div className="flex flex-col gap-3">
              <Field label="Load SKILL.md file (optional)">
                {(props) => <input {...props} type="file" accept=".md,text/markdown,text/plain" className="input" onChange={onMarkdownFile} />}
              </Field>
              <Field label="SKILL.md content" hint="Must start with YAML frontmatter (---) containing name and description.">
                {(props) => (
                  <textarea
                    {...props}
                    rows={12}
                    spellCheck={false}
                    className="input font-mono text-xs leading-5"
                    placeholder={"---\nname: my-imported-skill\ndescription: Standardizes UI rules. Use when building web interfaces.\nmetadata:\n  version: \"1.0.0\"\n---\n\n## Custom instructions\n\nKeep buttons accessible."}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                )}
              </Field>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Field label="Skill ZIP archive (≤ 2 MB)" hint="Allowed paths: SKILL.md and Frontend or Testing reference files.">
                {(props) => <input {...props} type="file" accept=".zip,application/zip" className="input" onChange={onZipFile} />}
              </Field>
              {zipName && (
                <div role="status" className="flex flex-col gap-2 rounded-xl border border-line bg-subtle p-3 text-xs">
                  <p className="font-mono font-semibold">Ready to import: {zipName}</p>
                  {zipPreview.length > 0 && (
                    <ul className="space-y-1">
                      {zipPreview.map((item) => (
                        <li key={`${item.status}-${item.path}`} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono break-all">{item.path}</span>
                          <Badge tone={item.status === "accepted" ? "success" : "danger"}>
                            {item.status === "accepted" ? "Will import" : `Rejected: ${item.reason}`}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            <Field label="Display Name (optional)" hint="Overrides the title generated from slug.">
              {(props) => <input {...props} className="input" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />}
            </Field>
            <Field label="Slug (optional)" hint="Leave blank to auto-deduplicate from frontmatter.">
              {(props) => <input {...props} className="input font-mono" maxLength={64} value={slug} onChange={(e) => setSlug(e.target.value)} />}
            </Field>
            <Field label="Category">
              {(props) => (
                <select {...props} className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {ALL_CATEGORIES.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={busy || (mode === "markdown" ? !content.trim() : !zipBase64)}>
              {busy ? "Importing…" : "Import Skill"}
            </button>
          </div>
        </section>

        <aside className="card flex flex-col gap-2 text-sm">
          <h2 className="font-semibold">Import Safety Guarantees</h2>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>YAML frontmatter is parsed safely without executing code.</li>
            <li>Path traversal (<code>..</code>, absolute paths, backslashes) is rejected.</li>
            <li>Only the 4 core skill files are allowed from ZIP packages.</li>
            <li>Archives are limited to 2 MB compressed / 4 MB uncompressed.</li>
            <li>User notes are preserved under <code>## Custom instructions</code>.</li>
          </ul>
        </aside>
      </form>
    </>
  );
}
