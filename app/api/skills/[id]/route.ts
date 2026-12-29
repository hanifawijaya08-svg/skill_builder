import { getService } from "@/lib/db";
import { route } from "@/lib/http";
import type { ProjectPatch } from "@/lib/service";

export const GET = route<{ id: string }>(async ({ params }) => getService().detail(params.id));
export const PATCH = route<{ id: string }>(async ({ params, body }) => getService().updateProject(params.id, body as unknown as ProjectPatch));
