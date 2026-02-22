// GET /api/decisions/list
import { NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, seedDemoData } from "@/lib/store/decisions";
import { generateId } from "@/lib/utils";
import { getReadinessStatus } from "@/lib/engines/decision-score";
import type { DecisionCard, WarRoomSnapshot } from "@/lib/types/domain";

export async function GET() {
  try {
    const ctx = { ...DEMO_TENANT, requestId: generateId() };

    // Seed demo data on first load
    seedDemoData(ctx);

    const decisions = DecisionRepository.findAll(ctx);

    // Build decision cards
    const cards: DecisionCard[] = decisions.map((d) => ({
      decisionId: d.decisionId,
      title: d.title,
      status: d.status,
      impactLevel: d.impactLevel,
      decisionScore: d.decisionScore,
      riskScore: d.riskScore,
      confidence: d.confidence.effective,
      readiness: getReadinessStatus(d.decisionScore, d.riskScore, d.confidence.effective),
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }));

    // Build portfolio snapshot
    const byStatus = decisions.reduce(
      (acc, d) => {
        acc[d.status] = (acc[d.status] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const scoredDecisions = decisions.filter((d) => d.decisionScore > 0);
    const avgScore =
      scoredDecisions.length > 0
        ? scoredDecisions.reduce((sum, d) => sum + d.decisionScore, 0) /
          scoredDecisions.length
        : 0;

    const avgRisk =
      decisions.length > 0
        ? decisions.reduce((sum, d) => sum + d.riskScore, 0) / decisions.length
        : 0;

    const totalExpectedValue = decisions.reduce(
      (sum, d) => sum + (d.financialProjection?.p50 ?? 0),
      0
    );

    // Overall readiness
    const greenCount = cards.filter((c) => c.readiness === "GREEN").length;
    const redCount = cards.filter((c) => c.readiness === "RED").length;
    const overallReadiness =
      redCount > greenCount ? "RED" : greenCount > 0 ? "GREEN" : "YELLOW";

    // Top risks
    const allRisks = decisions.flatMap((d) => d.riskMatrix);
    const topRisks = allRisks
      .filter((r) => r.riskLevel === "CRITICAL" || r.riskLevel === "HIGH")
      .slice(0, 5);

    // Agent health
    const boardRunsToday = decisions.filter(
      (d) =>
        d.boardSummary &&
        new Date(d.boardSummary.executedAt).toDateString() ===
          new Date().toDateString()
    ).length;

    const avgConfidence =
      decisions.length > 0
        ? decisions.reduce((sum, d) => sum + d.confidence.effective, 0) /
          decisions.length
        : 0;

    const snapshot: WarRoomSnapshot = {
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      generatedAt: new Date().toISOString(),
      decisionReadiness: overallReadiness as "GREEN" | "YELLOW" | "RED",
      activeDecisions: cards,
      topRisks,
      portfolioSnapshot: {
        totalDecisions: decisions.length,
        byStatus: byStatus as Record<string, number>,
        avgScore,
        avgRisk,
        totalExpectedValue,
      },
      agentHealth: {
        status: avgConfidence >= 0.65 ? "GREEN" : avgConfidence >= 0.4 ? "YELLOW" : "RED",
        boardRunsToday,
        boardRunsLimit: 10,
        avgConfidence,
        lastRunAt: decisions
          .filter((d) => d.boardSummary)
          .sort(
            (a, b) =>
              new Date(b.boardSummary!.executedAt).getTime() -
              new Date(a.boardSummary!.executedAt).getTime()
          )[0]?.boardSummary?.executedAt,
      },
      confidenceSummary: {
        overall: avgConfidence,
        trend: "STABLE",
        lowConfidenceDecisions: decisions.filter(
          (d) => d.confidence.effective < 0.4
        ).length,
      },
    };

    return NextResponse.json({ snapshot, decisions });
  } catch (error) {
    console.error("[GET /api/decisions/list]", error);
    return NextResponse.json({ error: "Failed to fetch decisions" }, { status: 500 });
  }
}
