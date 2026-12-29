import { getService } from "@/lib/db";
import { route } from "@/lib/http";
import type { DesignDna } from "@/lib/types";

export const GET = route(async () => ({ entries: await getService().listDna() }));
export const POST = route(async ({ body }) => getService().saveDna(body.tokens as DesignDna));
