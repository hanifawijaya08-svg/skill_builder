import { getService } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { route } from "@/lib/http";

export const POST = route<{ id: string; proposalId: string }>(async ({ params, body }) => {
  if (typeof body.variantIndex !== "number" || typeof body.expectedRevision !== "number") {
    throw new ApiError(400, "VALIDATION_FAILED", "Send `variantIndex` and `expectedRevision` numbers.");
  }
  return getService().applyAiProposal(params.id, params.proposalId, body.variantIndex, body.expectedRevision);
});
