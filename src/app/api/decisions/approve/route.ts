// POST /api/decisions/approve
import { NextRequest, NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, AuditRepository, createAuditEvent } from "@/lib/store/decisions";
import { runApprovalGate } from "@/lib/engines/policy-compiler";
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

    // Run policy gate
    const gateResult = runApprovalGate(decision);

    if (!gateResult.canApprove) {
      // Audit: policy blocked
      AuditRepository.append(
        createAuditEvent(ctx, "POLICY_BLOCKED", "DECISION", decisionId, undefined, {
          blockedBy: gateResult.blockedBy,
        })
      );

      return NextResponse.json(
        {
          error: "Approval blocked by governance policies",
          blockedBy: gateResult.blockedBy,
          violations: gateResult.violations,
        },
        { status: 422 }
      );
    }

    const updated = {
      ...decision,
      status: "APPROVED" as const,
      updatedAt: new Date().toISOString(),
    };

    DecisionRepository.save(ctx, updated);

    AuditRepository.append(
      createAuditEvent(ctx, "DECISION_APPROVED", "DECISION", decisionId, undefined, {
        status: "APPROVED",
        policyResult: gateResult,
      })
    );

    return NextResponse.json({ decision: updated, policyResult: gateResult });
  } catch (error) {
    console.error("[POST /api/decisions/approve]", error);
    return NextResponse.json({ error: "Failed to approve decision" }, { status: 500 });
  }
}
