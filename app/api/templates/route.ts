import { getService } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { route } from "@/lib/http";
import { SKILL_TEMPLATES } from "@/lib/templates";

export const GET = route(async () => ({ templates: SKILL_TEMPLATES }));

export const POST = route(async ({ body }) => {
  if (typeof body.templateId !== "string" || !body.templateId.trim()) {
    throw new ApiError(400, "VALIDATION_FAILED", "Choose a template.");
  }
  return getService().createFromTemplate(body.templateId, {
    displayName: body.displayName,
    slug: body.slug,
  });
});
