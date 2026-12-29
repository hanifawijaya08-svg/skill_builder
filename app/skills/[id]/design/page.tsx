import { FlowLibrary } from "@/components/dna-library";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <FlowLibrary skillId={(await params).id} />;
}
