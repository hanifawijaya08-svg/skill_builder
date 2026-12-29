import { getService } from "@/lib/db";
import { route } from "@/lib/http";

export const GET = route(async () => ({ skills: await getService().listProjects() }));
export const POST = route(async ({ body }) => getService().createProject(body));
