import { getService } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { route } from "@/lib/http";

export const POST = route<{ id: string; snapshotId: string }>(async ({ params, body }) => {
  if (typeof body.expectedRevision !== "number") {
    throw new ApiError(400, "VALIDATION_FAILED", "Reload the page and try again.");
  }
  return getService().restoreSnapshot(params.id, params.snapshotId, body.expectedRevision);
});
