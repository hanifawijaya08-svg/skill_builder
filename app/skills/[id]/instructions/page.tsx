"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useRegenerate } from "@/components/regenerate-dialog";
import { SaveError, SavePill } from "@/components/save-status";
import { Alert, Field, Loading, PageHeader, Stepper } from "@/components/ui";
import { api, type RequestError, type SaveStatus, useUnsavedWarning } from "@/lib/client";
import type { ProjectDetail } from "@/lib/types";

function Preview({ content }: { content: string }) {
  const fm = /^---\n[\s\S]*?\n---\n/.exec(content)?.[0] ?? "";
  return (
    <div className="md text-sm">
      {fm && <pre className="whitespace-pre-wrap"><code>{fm.trim()}</code></pre>}
      {/* Raw HTML is dropped, and links are not followed: they point at files inside the package. */}
      <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{ a: ({ children }) => <span className="text-primary underline">{children}</span>, img: () => null }}>{content.slice(fm.length)}</Markdown>
    </div>
  );
}

export default function Editor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { runRegenerate, dialog } = useRegenerate();
  const [detail, setDetail] = useState<ProjectDetail>();
  const [path, setPath] = useState("SKILL.md");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<RequestError>();
  const [view, setView] = useState<"edit" | "preview">("edit");
  const area = useRef<HTMLTextAreaElement>(null);
  const jump = useRef<number>(0);
  const state = useRef({ revision: 0, path: "SKILL.md", text: "", dirty: false, queue: Promise.resolve(), timer: 0 });
  useUnsavedWarning(status !== "saved");

  const show = useCallback((d: ProjectDetail, target: string) => {
    const file = d.files.find((f) => f.path === target) ?? d.files[0];
    Object.assign(state.current, { revision: d.project.revision, path: file?.path ?? target, text: file?.content ?? "", dirty: false });
    setDetail(d); setPath(state.current.path); setText(state.current.text); setStatus("saved"); setError(undefined);
  }, []);

  const load = useCallback(() => {
    const query = new URLSearchParams(window.location.search);
    jump.current = Number(query.get("line")) || 0;
    setError(undefined);
    api<ProjectDetail>(`/api/skills/${id}`).then((d) => show(d, query.get("file") ?? "SKILL.md"), setError);
  }, [id, show]);
  useEffect(load, [load]);

  // Put the cursor on the line a validation finding points at.
  useEffect(() => {
    const el = area.current;
    if (!el || !jump.current) return;
    const lines = el.value.split("\n");
    const start = lines.slice(0, jump.current - 1).join("\n").length + (jump.current > 1 ? 1 : 0);
    el.focus();
    el.setSelectionRange(start, start + (lines[jump.current - 1]?.length ?? 0));
    el.scrollTop = Math.max(0, (jump.current - 4) * 20);
    jump.current = 0;
  }, [text]);

  const flush = useCallback(async () => {
    const s = state.current;
    window.clearTimeout(s.timer);
    let ok = true;
    s.queue = s.queue.then(async () => {
      if (!s.dirty) return;
      const sent = s.text;
      setStatus("saving");
      try {
        const d = await api<ProjectDetail>(`/api/skills/${id}/files/${s.path}`, "PUT", { content: sent, expectedRevision: s.revision });
        s.revision = d.project.revision;
        s.dirty = s.text !== sent;
        setDetail(d); setError(undefined); setStatus(s.dirty ? "unsaved" : "saved");
      } catch (e) {
        ok = false; setError(e as RequestError); setStatus("failed");
      }
    });
    await s.queue;
    return ok;
  }, [id]);
  useEffect(() => () => void flush(), [flush]);

  const edit = (value: string) => {
    Object.assign(state.current, { text: value, dirty: true });
    setText(value); setStatus("unsaved");
    window.clearTimeout(state.current.timer);
    state.current.timer = window.setTimeout(flush, 1200);
  };
  const open = async (target: string) => { if ((await flush()) && detail) { const d = await api<ProjectDetail>(`/api/skills/${id}`); show(d, target); } };

  if (!detail) return <Loading error={error?.message} retry={load} />;
  const file = detail.files.find((f) => f.path === path);

  const redo = async () => {
    try {
      if (await flush()) { const d = await runRegenerate(id); if (d) show(d, path); }
    } catch (e) { setError(e as RequestError); }
  };

  return (
    <>
      <Stepper step={5} skillId={id} builderType={detail.config.project.builderType} />
      <PageHeader title="Skill Instruction Editor" description="Review and refine the Markdown files before validation.">
        <SavePill status={status} />
        <button type="button" className="btn btn-secondary" disabled={!file || text === file.generated_content} onClick={() => confirm("Discard your edits to this file since the last generation?") && edit(file!.generated_content)}>Revert Edits</button>
        <button type="button" className="btn btn-primary" disabled={!file} onClick={async () => (await flush()) && router.push(`/skills/${id}/validate`)}>Continue to Validation</button>
      </PageHeader>
      <SaveError error={error} reload={load} />
      {!detail.files.length ? (
        <div className="card"><p className="mb-3">No files yet.</p><Link className="btn btn-primary" href={`/skills/${id}/rules`}>Choose rules and generate</Link></div>
      ) : (
        <>
          {detail.stale && <Alert tone="warning">Settings changed after these files were generated. <button type="button" className="font-semibold underline" onClick={redo}>Regenerate now</button></Alert>}
          <div className="grid items-start gap-4 lg:grid-cols-[230px_1fr]">
            <div className="lg:hidden"><Field label="File">{(p) => <select {...p} className="input" value={path} onChange={(e) => open(e.target.value)}>{detail.files.map((f) => <option key={f.path}>{f.path}</option>)}</select>}</Field></div>
            <nav aria-label="Package files" className="card hidden flex-col gap-1 p-2 lg:flex">
              {detail.files.map((f) => <button key={f.path} type="button" aria-current={f.path === path ? "true" : undefined} className={`min-h-11 rounded-lg px-3 text-left font-mono text-xs break-all ${f.path === path ? "bg-subtle font-semibold text-primary" : "hover:bg-subtle"}`} onClick={() => open(f.path)}>{f.path}</button>)}
            </nav>
            <div>
              <div className="mb-2 flex gap-2 xl:hidden" role="group" aria-label="View">
                {(["edit", "preview"] as const).map((v) => <button key={v} type="button" aria-pressed={view === v} className={`btn ${view === v ? "btn-primary" : "btn-secondary"}`} onClick={() => setView(v)}>{v === "edit" ? "Edit" : "Preview"}</button>)}
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <div className={view === "edit" ? "" : "hidden xl:block"}>
                  <Field label={`Edit ${path}`} hint="Text between the generated markers is replaced on regeneration. Keep your own notes under Custom instructions.">
                    {(p) => <textarea {...p} ref={area} wrap="off" spellCheck={false} className="input h-[60vh] font-mono text-xs leading-5" value={text} onChange={(e) => edit(e.target.value)} />}
                  </Field>
                </div>
                <section aria-label="Preview" className={`card h-[64vh] overflow-auto ${view === "preview" ? "" : "hidden xl:block"}`}><Preview content={text} /></section>
              </div>
            </div>
          </div>
        </>
      )}
      {dialog}
    </>
  );
}
