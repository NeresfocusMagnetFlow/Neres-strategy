// GET /api/decisions/[id]
// PATCH /api/decisions/[id]
import { NextRequest, NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, AuditRepository, createAuditEvent, seedDemoData } from "@/lib/store/decisions";
import { compileDecisionPolicies } from "@/lib/engines/policy-compiler";
import { generateId } from "@/lib/utils";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ctx = { ...DEMO_TENANT, requestId: generateId() };

    // Ensure demo data is seeded
    seedDemoData(ctx);

    const decision = DecisionRepository.findById(ctx, id);
    if (!decision) {
      return NextResponse.json({ error: "Decision not found" }, { status: 404 });
    }

    const policyResult = compileDecisionPolicies(decision);
    const auditTrail = AuditRepository.findByEntity(ctx, id);

    return NextResponse.json({ decision, policyResult, auditTrail });
  } catch (error) {
    console.error("[GET /api/decisions/[id]]", error);
    return NextResponse.json({ error: "Failed to fetch decision" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ctx = { ...DEMO_TENANT, requestId: generateId() };
    const body = await req.json();

    const decision = DecisionRepository.findById(ctx, id);
    if (!decision) {
      return NextResponse.json({ error: "Decision not found" }, { status: 404 });
    }

    const before = { ...decision };
    const updated = {
      ...decision,
      ...body,
      decisionId: id, // Prevent ID override
      tenantId: ctx.tenantId, // Prevent tenant override
      workspaceId: ctx.workspaceId,
      updatedAt: new Date().toISOString(),
    };

    DecisionRepository.save(ctx, updated);

    AuditRepository.append(
      createAuditEvent(ctx, "DECISION_STRUCTURED", "DECISION", id, before, updated)
    );

    const policyResult = compileDecisionPolicies(updated);

    return NextResponse.json({ decision: updated, policyResult });
  } catch (error) {
    console.error("[PATCH /api/decisions/[id]]", error);
    return NextResponse.json({ error: "Failed to update decision" }, { status: 500 });
  }
}
