import { redirect } from "next/navigation";
export default async function Skill({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/skills/${(await params).id}/details`);
}
