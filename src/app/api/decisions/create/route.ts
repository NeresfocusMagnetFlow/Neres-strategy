// POST /api/decisions/create
import { NextRequest, NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, AuditRepository, createAuditEvent } from "@/lib/store/decisions";
import { calibrateConfidence } from "@/lib/engines/decision-score";
import { generateId } from "@/lib/utils";
import type { DecisionRecord } from "@/lib/types/domain";

export async function POST(req: NextRequest) {
  try {
    const ctx = { ...DEMO_TENANT, requestId: generateId() };
    const body = await req.json();

    const { title, objective, impactLevel, reversibility, financialProjection } = body;

    if (!title || !objective || !impactLevel) {
      return NextResponse.json(
        { error: "title, objective, and impactLevel are required" },
        { status: 400 }
      );
    }

    const decisionId = generateId();
    const now = new Date().toISOString();

    const confidence = calibrateConfidence({
      impactLevel,
      financialProjection,
      assumptions: [],
      riskMatrix: [],
    });

    const decision: DecisionRecord = {
      decisionId,
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title,
      objective,
      impactLevel,
      riskScore: 0,
      decisionScore: 0,
      status: "DRAFT",
      confidence,
      reversibility,
      financialProjection,
      assumptions: [],
      initiatives: [],
      riskMatrix: [],
      auditTrail: [],
      createdAt: now,
      updatedAt: now,
    };

    DecisionRepository.save(ctx, decision);

    const auditEvent = createAuditEvent(
      ctx,
      "DECISION_CREATED",
      "DECISION",
      decisionId,
      undefined,
      { title, status: "DRAFT" }
    );
    AuditRepository.append(auditEvent);

    return NextResponse.json({ decision, auditEvent }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/decisions/create]", error);
    return NextResponse.json(
      { error: "Failed to create decision" },
      { status: 500 }
    );
  }
}
