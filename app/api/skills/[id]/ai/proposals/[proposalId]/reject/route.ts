import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const POST = route<{ id: string; proposalId: string }>(async ({ params }) =>
  getService().rejectAiProposal(params.id, params.proposalId),
);
