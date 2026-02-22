// POST /api/decisions/board-deliberate
import { NextRequest, NextResponse } from "next/server";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { DecisionRepository, AuditRepository, createAuditEvent } from "@/lib/store/decisions";
import { runBoardDeliberation } from "@/lib/engines/board-mode";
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

    // Run board deliberation
    const boardSummary = runBoardDeliberation(decision, ctx.userId);

    const updated = {
      ...decision,
      boardSummary,
      status: "BOARD_DELIBERATED" as const,
      updatedAt: new Date().toISOString(),
    };

    DecisionRepository.save(ctx, updated);

    // Audit: requested
    AuditRepository.append(
      createAuditEvent(ctx, "BOARD_DELIBERATION_REQUESTED", "DECISION", decisionId)
    );

    // Audit: completed
    AuditRepository.append(
      createAuditEvent(
        ctx,
        "BOARD_DELIBERATION_COMPLETED",
        "DECISION",
        decisionId,
        undefined,
        {
          recommendation: boardSummary.recommendation,
          confidence: boardSummary.confidence,
          dissents: boardSummary.dissents.length,
        }
      )
    );

    return NextResponse.json({ decision: updated, boardSummary });
  } catch (error) {
    console.error("[POST /api/decisions/board-deliberate]", error);
    return NextResponse.json({ error: "Failed to run board deliberation" }, { status: 500 });
  }
}
