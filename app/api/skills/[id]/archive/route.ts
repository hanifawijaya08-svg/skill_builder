import { getService } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { route } from "@/lib/http";

export const POST = route<{ id: string }>(async ({ params, body }) => {
  if (typeof body.archived !== "boolean" || typeof body.expectedRevision !== "number") {
    throw new ApiError(400, "VALIDATION_FAILED", "Send `archived` (boolean) and `expectedRevision` (number).");
  }
  return getService().setArchived(params.id, body.archived, body.expectedRevision);
});
