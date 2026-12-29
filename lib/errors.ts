import type { FieldError } from "./schema";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: FieldError[], public data?: unknown) {
    super(message);
  }
}
