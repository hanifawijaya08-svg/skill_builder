import { getService } from "@/lib/db";
import { route } from "@/lib/http";
import type { DesignDna } from "@/lib/types";

export const PATCH = route<{ id: string }>(async ({ params, body }) => getService().saveDna(body.tokens as DesignDna, params.id));
