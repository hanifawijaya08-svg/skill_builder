import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const PUT = route<{ id: string; path: string[] }>(async ({ params, body }) =>
  getService().saveFile(params.id, params.path.join("/"), body.content, Number(body.expectedRevision)),
);
