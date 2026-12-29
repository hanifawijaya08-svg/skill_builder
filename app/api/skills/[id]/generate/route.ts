import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const POST = route<{ id: string }>(async ({ params, body }) => getService().generate(params.id, { overwrite: body.overwrite === true }));
