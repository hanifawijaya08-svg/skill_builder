import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route<{ id: string }>(async ({ params }) => ({
  proposals: await getService().listAiProposals(params.id),
}));

export const POST = route<{ id: string }>(async ({ params, body }) =>
  getService().generateAiProposal(params.id, body),
);
