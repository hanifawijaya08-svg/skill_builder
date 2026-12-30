import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const POST = route(async ({ body }) => getService().testAiProvider(body));
