"use client";
import { useState } from "react";
import { Field } from "@/components/ui";
import {
  FONT_PAIRINGS,
  INTERFACE_FONTS,
  isCuratedInterfaceFont,
  isCuratedMonoFont,
  MONO_FONTS,
  resolvePreviewFont,
} from "@/lib/fonts";
import type { DesignDna } from "@/lib/types";

const CUSTOM_OPTION = "__custom__";

export function TypographyPicker({
  value,
  onChange,
  fontError,
  monoError,
  sizeError,
  compact = false,
}: {
  value: DesignDna["typography"];
  onChange: (next: DesignDna["typography"]) => void;
  fontError?: string;
  monoError?: string;
  sizeError?: string;
  compact?: boolean;
}) {
  const [forceCustomSans, setForceCustomSans] = useState(false);
  const [forceCustomMono, setForceCustomMono] = useState(false);

  const sansIsCustom = forceCustomSans || !isCuratedInterfaceFont(value.fontFamily);
  const monoIsCustom = forceCustomMono || !isCuratedMonoFont(value.monoFontFamily);

  const activeSansSelect = sansIsCustom
    ? CUSTOM_OPTION
    : INTERFACE_FONTS.find((f) => f.name.toLowerCase() === value.fontFamily.trim().toLowerCase())?.name ?? CUSTOM_OPTION;
  const activeMonoSelect = monoIsCustom
    ? CUSTOM_OPTION
    : MONO_FONTS.find((f) => f.name.toLowerCase() === value.monoFontFamily.trim().toLowerCase())?.name ?? CUSTOM_OPTION;

  const set = (patch: Partial<DesignDna["typography"]>) => onChange({ ...value, ...patch });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Curated Font Pairings (1-Click)</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Curated font pairings">
          {FONT_PAIRINGS.map((pair) => {
            const active =
              value.fontFamily.trim().toLowerCase() === pair.fontFamily.toLowerCase() &&
              value.monoFontFamily.trim().toLowerCase() === pair.monoFontFamily.toLowerCase();
            return (
              <button
                key={pair.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setForceCustomSans(false);
                  setForceCustomMono(false);
                  set({
                    fontFamily: pair.fontFamily,
                    monoFontFamily: pair.monoFontFamily,
                    headingWeight: pair.recommendedWeight,
                  });
                }}
                className={`min-w-0 rounded-xl border p-2.5 text-left transition-colors ${active ? "border-2 border-primary bg-subtle" : "border-line bg-surface hover:border-primary"}`}
              >
                <span
                  className="block text-lg leading-tight text-ink"
                  style={{ fontFamily: resolvePreviewFont(pair.fontFamily, "sans"), fontWeight: pair.recommendedWeight }}
                >
                  Aa
                </span>
                <span className="mt-0.5 block truncate text-xs font-semibold text-ink">{pair.label}</span>
                <span className="block truncate text-[11px] text-muted">{pair.vibe}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`grid gap-3 ${compact ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
        <div className="flex flex-col gap-2">
          <Field label="Interface font" error={!sansIsCustom ? fontError : undefined}>
            {(props) => (
              <select
                {...props}
                className="input"
                value={activeSansSelect}
                onChange={(e) => {
                  const chosen = e.target.value;
                  if (chosen === CUSTOM_OPTION) {
                    setForceCustomSans(true);
                  } else {
                    setForceCustomSans(false);
                    set({ fontFamily: chosen });
                  }
                }}
              >
                {INTERFACE_FONTS.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.name}{f.category === "serif" ? " (Serif)" : ""}
                  </option>
                ))}
                <option value={CUSTOM_OPTION}>Custom font…</option>
              </select>
            )}
          </Field>
          {sansIsCustom && (
            <Field label="Custom interface font" error={fontError} hint="Enter any Google Font or system font name.">
              {(props) => (
                <input
                  {...props}
                  className="input"
                  maxLength={80}
                  placeholder="e.g. Lora"
                  value={value.fontFamily}
                  onChange={(e) => set({ fontFamily: e.target.value })}
                />
              )}
            </Field>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Field label="Mono font" error={!monoIsCustom ? monoError : undefined}>
            {(props) => (
              <select
                {...props}
                className="input"
                value={activeMonoSelect}
                onChange={(e) => {
                  const chosen = e.target.value;
                  if (chosen === CUSTOM_OPTION) {
                    setForceCustomMono(true);
                  } else {
                    setForceCustomMono(false);
                    set({ monoFontFamily: chosen });
                  }
                }}
              >
                {MONO_FONTS.map((f) => (
                  <option key={f.name} value={f.name}>{f.name}</option>
                ))}
                <option value={CUSTOM_OPTION}>Custom font…</option>
              </select>
            )}
          </Field>
          {monoIsCustom && (
            <Field label="Custom mono font" error={monoError} hint="Enter any monospace font name.">
              {(props) => (
                <input
                  {...props}
                  className="input"
                  maxLength={80}
                  placeholder="e.g. Cascadia Code"
                  value={value.monoFontFamily}
                  onChange={(e) => set({ monoFontFamily: e.target.value })}
                />
              )}
            </Field>
          )}
        </div>

        <Field label="Base size (px)" error={sizeError}>
          {(props) => (
            <input
              {...props}
              type="number"
              min={14}
              max={20}
              className="input"
              value={value.baseSize}
              onChange={(e) => {
                const n = Math.min(20, Math.max(14, Number(e.target.value) || 16));
                set({ baseSize: n });
              }}
            />
          )}
        </Field>
        <Field label="Heading weight">
          {(props) => (
            <select
              {...props}
              className="input"
              value={value.headingWeight}
              onChange={(e) => set({ headingWeight: Number(e.target.value) })}
            >
              {[500, 600, 700, 800].map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          )}
        </Field>
      </div>

      <div className="rounded-xl border border-line bg-subtle p-3">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Live Specimen</p>
        <p
          className="text-lg leading-snug text-ink break-words"
          style={{ fontFamily: resolvePreviewFont(value.fontFamily, "sans"), fontWeight: value.headingWeight }}
        >
          Clear hierarchy makes interfaces effortless
        </p>
        <p
          className="mt-1 text-muted break-words"
          style={{ fontFamily: resolvePreviewFont(value.fontFamily, "sans"), fontSize: `${Math.min(18, Math.max(13, value.baseSize - 1))}px` }}
        >
          {value.fontFamily} · {value.baseSize}px body · weight {value.headingWeight}
        </p>
        <code
          className="mt-1.5 inline-block rounded bg-surface px-2 py-0.5 text-xs text-primary border border-line"
          style={{ fontFamily: resolvePreviewFont(value.monoFontFamily, "mono") }}
        >
          {value.monoFontFamily}: const ready = true;
        </code>
      </div>
    </div>
  );
}
