"use client";
import { stringify } from "yaml";
import { Field } from "@/components/ui";
import { CATEGORIES, slugify, TESTING_CATEGORIES } from "@/lib/constants";
import type { BuilderType } from "@/lib/types";

export type Metadata = { displayName: string; slug: string; description: string; category: string; version: string; tags?: string[] };

export const parseTags = (text: string) => [...new Set(text.split(",").map((t) => slugify(t)).filter(Boolean))].slice(0, 8);

export function metadataErrors(m: Metadata): Record<string, string> {
  const e: Record<string, string> = {};
  if (!m.displayName.trim()) e.displayName = "Enter a name.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(m.slug) || m.slug.length > 64) e.slug = "Use lowercase letters, numbers and single hyphens.";
  if (!m.description.trim()) e.description = "Say what the skill does and when to use it.";
  if (!m.category) e.category = "Choose a category.";
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(m.version)) e.version = "Use MAJOR.MINOR.PATCH, such as 1.0.0.";
  return e;
}

export function MetadataForm({ value, errors, tagText, onTagText, onChange, builderType = "frontend" }: {
  value: Metadata; errors: Record<string, string>; tagText: string; onTagText: (t: string) => void; onChange: (patch: Partial<Metadata>) => void; builderType?: BuilderType;
}) {
  const categories = builderType === "testing" ? TESTING_CATEGORIES : CATEGORIES;
  const preview = stringify({ name: value.slug, description: value.description, metadata: { version: value.version } }, { lineWidth: 0 });
  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <div className="card flex flex-col gap-4 lg:col-span-2">
        <Field label="Skill Display Name" error={errors.displayName}>{(p) => <input {...p} name="displayName" className="input" maxLength={80} value={value.displayName} onChange={(e) => onChange({ displayName: e.target.value })} />}</Field>
        <Field label="Skill Slug" error={errors.slug} hint="Folder name and skill name.">{(p) => <input {...p} name="slug" className="input font-mono" maxLength={64} value={value.slug} onChange={(e) => onChange({ slug: e.target.value })} />}</Field>
        <Field label="Description" error={errors.description} hint={`${value.description.length} / 1024 · what it does and when to use it`}>{(p) => <textarea {...p} name="description" rows={4} className="input" maxLength={1024} value={value.description} onChange={(e) => onChange({ description: e.target.value })} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" error={errors.category}>{(p) => <select {...p} name="category" className="input" value={value.category} onChange={(e) => onChange({ category: e.target.value })}><option value="">Choose…</option>{categories.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field>
          <Field label="Version" error={errors.version}>{(p) => <input {...p} name="version" className="input" value={value.version} onChange={(e) => onChange({ version: e.target.value })} />}</Field>
          <Field label="Skill Standard">{(p) => <input {...p} className="input bg-subtle" readOnly value="Agent Skills (choose platform on Export)" />}</Field>
          <Field label="Tags (optional)" hint="Comma separated, up to 8.">{(p) => <input {...p} name="tags" className="input" value={tagText} onChange={(e) => { onTagText(e.target.value); onChange({ tags: parseTags(e.target.value) }); }} />}</Field>
        </div>
      </div>
      <aside className="card">
        <h2 className="mb-2 font-semibold">Metadata Preview</h2>
        <pre className="overflow-x-auto rounded-lg bg-subtle p-3 text-xs whitespace-pre-wrap">{`---\n${preview}---`}</pre>
      </aside>
    </div>
  );
}
