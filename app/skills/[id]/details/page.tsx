"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { MetadataForm, metadataErrors } from "@/components/metadata-form";
import { SaveError, SavePill } from "@/components/save-status";
import { Loading, PageHeader, Stepper } from "@/components/ui";
import { useProject } from "@/lib/client";

export default function Details() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const p = useProject(id);
  const [tagText, setTagText] = useState<string>();
  if (!p.config) return <Loading error={p.error?.message} retry={p.load} />;
  const value = p.config.project;
  const isTesting = value.builderType === "testing";
  const errors = metadataErrors(value);
  return (
    <>
      <Stepper step={2} skillId={id} builderType={value.builderType} />
      <PageHeader title="Skill Metadata" description="Changes are saved automatically."><SavePill status={p.status} /></PageHeader>
      <SaveError error={p.error} reload={p.load} />
      <MetadataForm value={value} errors={errors} tagText={tagText ?? (value.tags ?? []).join(", ")} onTagText={setTagText} builderType={value.builderType}
        onChange={(patch) => p.change((c) => ({ ...c, project: { ...c.project, ...patch } }))} />
      <div className="mt-6 flex justify-end">
        <button type="button" className="btn btn-primary" disabled={Object.keys(errors).length > 0}
          onClick={async () => (await p.flush()) && router.push(`/skills/${id}/${isTesting ? "testing" : "design"}`)}>
          {isTesting ? "Continue to Test Strategy" : "Continue to Design DNA"}
        </button>
      </div>
    </>
  );
}
