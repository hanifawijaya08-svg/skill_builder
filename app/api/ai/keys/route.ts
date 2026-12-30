import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const POST = route(async ({ body }) => getService().saveAiProviderKey(body.provider, body.apiKey));
export const DELETE = route(async ({ body }) => getService().deleteAiProviderKey(body.provider));
