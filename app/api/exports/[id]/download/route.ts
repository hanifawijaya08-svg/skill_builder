import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route<{ id: string }>(async ({ params }) => {
  const { zip, filename } = await getService().download(params.id);
  return new Response(zip as BodyInit, { headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${filename}"` } });
});
