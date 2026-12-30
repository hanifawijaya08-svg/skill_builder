import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route<{ id: string }>(async ({ params }) => ({
  snapshots: await getService().listSnapshots(params.id),
}));

export const POST = route<{ id: string }>(async ({ params, body }) =>
  getService().createSnapshot(params.id, body.label, "manual"),
);
