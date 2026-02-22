import { DecisionWorkspace } from "@/components/sections/decision-workspace";

export default async function DecisionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DecisionWorkspace decisionId={id} />;
}
