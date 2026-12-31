import Ajv2020 from "ajv/dist/2020";
import type { ErrorObject } from "ajv";
import schema from "./skill-config.schema.json";

export type FieldError = { path: string; message: string };
export const HTTPS_ORIGIN_RE = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]{1,5})?$/;

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

function toField(e: ErrorObject): FieldError {
  const extra = e.keyword === "required" ? `/${e.params.missingProperty}` : e.keyword === "additionalProperties" ? `/${e.params.additionalProperty}` : "";
  return { path: (e.instancePath + extra).slice(1).replaceAll("/", "."), message: e.message ?? "is invalid" };
}

/** draft = true lets rule lists be empty while the user is still choosing them. */
export function configErrors(config: unknown, { draft = false } = {}): FieldError[] {
  const errors: FieldError[] = [];
  if (!validate(config)) {
    errors.push(
      ...(validate.errors ?? [])
        .filter((e) => !(draft && e.keyword === "minItems" && e.instancePath.startsWith("/rules/")))
        .map(toField),
    );
  }
  const embeds = config && typeof config === "object" ? (config as { embeds?: { sandbox?: unknown } }).embeds : undefined;
  const sandbox = Array.isArray(embeds?.sandbox) ? embeds.sandbox : [];
  if (sandbox.includes("allow-scripts") && sandbox.includes("allow-same-origin")) {
    errors.push({
      path: "embeds.sandbox",
      message: "cannot combine allow-scripts and allow-same-origin (sandbox escape risk)",
    });
  }
  const testing = config && typeof config === "object" ? (config as { testing?: { pyramid?: { unitPct?: number; integrationPct?: number; e2ePct?: number } } }).testing : undefined;
  if (testing?.pyramid) {
    const { unitPct = 0, integrationPct = 0, e2ePct = 0 } = testing.pyramid;
    if (unitPct + integrationPct + e2ePct !== 100) {
      errors.push({
        path: "testing.pyramid",
        message: `Test pyramid percentages must sum to 100% (currently ${unitPct + integrationPct + e2ePct}%).`,
      });
    }
  }
  return errors;
}
