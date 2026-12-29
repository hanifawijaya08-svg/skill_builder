import Ajv2020 from "ajv/dist/2020";
import type { ErrorObject } from "ajv";
import schema from "./skill-config.schema.json";

export type FieldError = { path: string; message: string };

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

function toField(e: ErrorObject): FieldError {
  const extra = e.keyword === "required" ? `/${e.params.missingProperty}` : e.keyword === "additionalProperties" ? `/${e.params.additionalProperty}` : "";
  return { path: (e.instancePath + extra).slice(1).replaceAll("/", "."), message: e.message ?? "is invalid" };
}

/** draft = true lets rule lists be empty while the user is still choosing them. */
export function configErrors(config: unknown, { draft = false } = {}): FieldError[] {
  if (validate(config)) return [];
  return (validate.errors ?? [])
    .filter((e) => !(draft && e.keyword === "minItems" && e.instancePath.startsWith("/rules/")))
    .map(toField);
}
