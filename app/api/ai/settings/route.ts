import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route(async () => getService().getAiSettings());
export const PATCH = route(async ({ body }) => getService().updateAiSettings(body));
