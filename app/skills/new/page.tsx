"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, Field, PageHeader, Stepper } from "@/components/ui";

const NEW_SKILL_KEY = "new-skill";

function Choice({ name, checked, disabled, onChange, title, note }: { name: string; checked: boolean; disabled?: boolean; onChange?: () => void; title: string; note: string }) {
  return (
    <label className={`card flex cursor-pointer gap-3 ${checked ? "border-primary bg-subtle" : ""} ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange ?? (() => {})} className="mt-1 size-4 shrink-0" />
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-sm text-muted">{note}</span></span>
    </label>
  );
}

export default function CreateSkill() {
  const router = useRouter();
  const [builderType, setBuilderType] = useState<"frontend" | "testing">("frontend");
  const [startMode, setStartMode] = useState<"blank" | "preset">("blank");
  const [builderMode, setBuilderMode] = useState<"guided" | "visual" | "ai">("guided");
  const [displayName, setName] = useState("");

  useEffect(() => {
    const saved = JSON.parse(sessionStorage.getItem(NEW_SKILL_KEY) ?? "null");
    if (saved) {
      setBuilderType(saved.builderType === "testing" ? "testing" : "frontend");
      setStartMode(saved.startMode ?? "blank");
      setBuilderMode(saved.builderMode === "visual" || saved.builderMode === "ai" ? saved.builderMode : "guided");
      setName(saved.displayName ?? "");
    }
  }, []);

  const isTesting = builderType === "testing";

  const next = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = JSON.parse(sessionStorage.getItem(NEW_SKILL_KEY) ?? "{}");
    const safeMode = isTesting && builderMode === "ai" ? "guided" : builderMode;
    sessionStorage.setItem(NEW_SKILL_KEY, JSON.stringify({ ...saved, builderType, startMode, builderMode: safeMode, displayName: displayName.trim() }));
    router.push("/skills/new/details");
  };

  return (
    <form onSubmit={next} className="flex flex-col gap-6">
      <div>
        <Stepper step={1} builderType={builderType} />
        <PageHeader title="Create New Skill" description="Start with a guided setup, a curated template, or an imported skill.">
          <Link className="btn btn-secondary" href="/templates">Browse Templates</Link>
          <Link className="btn btn-secondary" href="/skills/import">Import Existing Skill</Link>
        </PageHeader>
      </div>
      <fieldset className="grid gap-3 md:grid-cols-3">
        <legend className="mb-2 font-semibold">Builder type</legend>
        <Choice name="type" checked={!isTesting} onChange={() => setBuilderType("frontend")} title="Frontend Skill Builder" note="Design tokens, components and accessibility rules." />
        <Choice name="type" checked={isTesting} onChange={() => { setBuilderType("testing"); if (builderMode === "ai") setBuilderMode("guided"); }} title="Testing Skill Builder" note="Test pyramid, anti-flaky rules, security & CI gates." />
        <Choice name="type" checked={false} disabled title="Documentation Skill Builder" note="Future" />
      </fieldset>
      <fieldset className="grid gap-3 md:grid-cols-2">
        <legend className="mb-2 font-semibold">Starting point</legend>
        <Choice name="start" checked={startMode === "blank"} onChange={() => setStartMode("blank")} title="Start from Scratch" note={isTesting ? "Begins with balanced QA defaults; customize freely." : "Begins with the default tokens and rules; change anything."} />
        <Choice name="start" checked={startMode === "preset"} onChange={() => setStartMode("preset")} title={isTesting ? "Use Testing Profile Preset" : "Use Design DNA Preset"} note={isTesting ? "Pick a ready-made testing profile in step 3." : "Pick a preset or your own Design DNA in step 3."} />
      </fieldset>
      <fieldset className="grid gap-3 md:grid-cols-3">
        <legend className="mb-2 font-semibold">Builder mode</legend>
        <Choice name="mode" checked={builderMode === "guided"} onChange={() => setBuilderMode("guided")} title="Guided" note="Best for beginners — step-by-step form" />
        <Choice name="mode" checked={builderMode === "visual"} onChange={() => setBuilderMode("visual")} title={isTesting ? "Strategy Studio" : "Visual"} note={isTesting ? "Live Test Pyramid & code blueprint" : "Edit design with Live Preview"} />
        <Choice name="mode" checked={!isTesting && builderMode === "ai"} disabled={isTesting} onChange={() => setBuilderMode("ai")} title="AI-Assisted" note={isTesting ? "Frontend only (for now)" : "Draft proposals with diff review before applying"} />
      </fieldset>
      <div className="card flex flex-col gap-4">
        <p className="text-sm"><strong>Standard:</strong> Agent Skills <Badge tone="warning">Test results in your chosen platform</Badge></p>
        <p className="text-sm text-muted">Export as an Agent Skills ZIP (Antigravity, Claude Code, Codex) or Combined Markdown (ChatGPT, Copilot) after validation.</p>
        <Field label="Skill Display Name (optional)" hint="You can confirm or change it in the next step.">
          {(p) => <input {...p} className="input" maxLength={80} placeholder={isTesting ? "Next.js QA Guardian" : "Modern Frontend Designer"} value={displayName} onChange={(e) => setName(e.target.value)} />}
        </Field>
      </div>
      <div className="flex justify-between gap-3">
        <Link className="btn btn-secondary" href="/dashboard" onClick={() => sessionStorage.removeItem(NEW_SKILL_KEY)}>Cancel</Link>
        <button className="btn btn-primary" type="submit">Continue to Skill Details</button>
      </div>
    </form>
  );
}
