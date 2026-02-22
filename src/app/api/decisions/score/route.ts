// POST /api/decisions/score
import { NextRequest, NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, AuditRepository, createAuditEvent } from "@/lib/store/decisions";
import {
  calculateDecisionScore,
  calculateRiskScore,
  calibrateConfidence,
} from "@/lib/engines/decision-score";
import { generateId } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ctx = { ...DEMO_TENANT, requestId: generateId() };
    const { decisionId } = await req.json();

    if (!decisionId) {
      return NextResponse.json({ error: "decisionId is required" }, { status: 400 });
    }

    const decision = DecisionRepository.findById(ctx, decisionId);
    if (!decision) {
      return NextResponse.json({ error: "Decision not found" }, { status: 404 });
    }

    const before = { decisionScore: decision.decisionScore, riskScore: decision.riskScore };

    // Recalibrate confidence
    const confidence = calibrateConfidence(decision);

    // Calculate scores
    const scoreComponents = calculateDecisionScore({ ...decision, confidence });
    const riskScore = calculateRiskScore(decision);

    const updated = {
      ...decision,
      confidence,
      decisionScore: scoreComponents.finalScore,
      riskScore,
      status: "SCORED" as const,
      updatedAt: new Date().toISOString(),
    };

    DecisionRepository.save(ctx, updated);

    const auditEvent = createAuditEvent(
      ctx,
      "DECISION_SCORED",
      "DECISION",
      decisionId,
      before,
      { decisionScore: scoreComponents.finalScore, riskScore }
    );
    AuditRepository.append(auditEvent);

    return NextResponse.json({
      decision: updated,
      scoreComponents,
      auditEvent,
    });
  } catch (error) {
    console.error("[POST /api/decisions/score]", error);
    return NextResponse.json({ error: "Failed to score decision" }, { status: 500 });
  }
}
