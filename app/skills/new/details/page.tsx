"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MetadataForm, metadataErrors, type Metadata } from "@/components/metadata-form";
import { Alert, PageHeader, Stepper } from "@/components/ui";
import { api, type RequestError, useUnsavedWarning } from "@/lib/client";
import { slugify } from "@/lib/constants";
import type { ProjectDetail } from "@/lib/types";

const KEY = "new-skill";
const empty: Metadata = { displayName: "", slug: "", description: "", category: "", version: "1.0.0", tags: [] };

export default function NewDetails() {
  const router = useRouter();
  const [value, setValue] = useState<Metadata>(empty);
  const [builderType, setBuilderType] = useState<"frontend" | "testing">("frontend");
  const [startMode, setStartMode] = useState("blank");
  const [builderMode, setBuilderMode] = useState<"guided" | "visual" | "ai">("guided");
  const [tagText, setTagText] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    const { builderType: bType, startMode: mode, builderMode: bMode, tagText: tags, slugTouched: touched, ...rest } = saved;
    const merged = { ...empty, ...rest };
    if (!touched) merged.slug = slugify(merged.displayName);
    setValue(merged);
    setBuilderType(bType === "testing" ? "testing" : "frontend");
    setStartMode(mode ?? "blank");
    setBuilderMode(bMode === "visual" || bMode === "ai" ? bMode : "guided");
    setTagText(tags ?? "");
    setSlugTouched(!!touched);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) sessionStorage.setItem(KEY, JSON.stringify({ ...value, builderType, startMode, builderMode, tagText, slugTouched }));
  }, [value, builderType, startMode, builderMode, tagText, slugTouched, ready]);
  useUnsavedWarning(!!value.description);

  const change = (patch: Partial<Metadata>) => {
    if ("slug" in patch) setSlugTouched(true);
    setValue((v) => {
      const next = { ...v, ...patch };
      if ("displayName" in patch && !slugTouched) next.slug = slugify(next.displayName);
      return next;
    });
  };

  async function create(stay: boolean) {
    const found = metadataErrors(value);
    setErrors(found); setFailure(undefined);
    const first = Object.keys(found)[0];
    if (first) return document.querySelector<HTMLElement>(`main [name="${first}"]`)?.focus();
    setBusy(true);
    try {
      const d = await api<ProjectDetail>("/api/skills", "POST", { ...value, builderType, startMode, builderMode });
      sessionStorage.removeItem(KEY);
      setReady(false);
      const nextStep = stay
        ? "details"
        : builderType === "testing"
          ? "testing"
          : builderMode === "ai"
            ? "ai"
            : builderMode === "visual"
              ? "visual"
              : "design";
      router.replace(`/skills/${d.project.id}/${nextStep}`);
    } catch (e) {
      const err = e as RequestError;
      setFailure(err.message);
      setErrors(Object.fromEntries(err.fields.map((f) => [f.path.replace("project.", ""), f.message])));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); create(false); }} noValidate>
      <Stepper step={2} builderType={builderType} />
      <PageHeader title="Skill Metadata" description="Confirm the identity of your skill. The project is saved when you continue."><span className="text-sm text-muted" role="status">{busy ? "Saving…" : "Not saved yet"}</span></PageHeader>
      {failure && <Alert>{failure}</Alert>}
      <MetadataForm value={value} errors={errors} tagText={tagText} onTagText={setTagText} onChange={change} builderType={builderType} />
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Link className="btn btn-secondary" href="/skills/new">Back to Create Skill</Link>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => create(true)}>Save Draft</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {builderType === "testing" ? "Continue to Test Strategy" : "Continue to Design DNA"}
          </button>
        </div>
      </div>
    </form>
  );
}
