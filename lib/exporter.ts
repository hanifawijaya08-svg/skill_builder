import { createHash } from "node:crypto";
import { zipSync, strToU8 } from "fflate";
import { ALL_PACKAGE_PATHS } from "./constants";
import type { FileMap } from "./types";

export const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");
export const MAX_ZIP_BYTES = 25 * 1024 * 1024;

/** Same files in, same bytes out: fixed order and timestamp. */
export function buildZip(files: FileMap): Uint8Array {
  const entries = Object.fromEntries([...ALL_PACKAGE_PATHS].sort().filter((p) => p in files).map((p) => [p, strToU8(files[p])]));
  return zipSync(entries, { mtime: new Date(1980, 0, 1, 0, 0, 0), level: 6 });
}

export const describeFiles = (files: FileMap) =>
  Object.keys(files).sort().map((path) => ({ path, content: files[path], sha256: sha256(files[path]), bytes: Buffer.byteLength(files[path]) }));
