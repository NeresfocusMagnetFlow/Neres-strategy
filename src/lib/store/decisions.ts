// ============================================================
// Neres Boardroom™ — In-Memory Multi-Tenant Store
// Simulates POOL model with tenant isolation
// In production: replace with Drizzle + PostgreSQL + RLS
// ============================================================

import type {
  DecisionRecord,
  AuditEvent,
  Execution,
  TenantContext,
} from "@/lib/types/domain";
import { generateId } from "@/lib/utils";

// ─── In-Memory Store ─────────────────────────────────────────
const decisions = new Map<string, DecisionRecord>();
const auditEvents: AuditEvent[] = [];
const executions = new Map<string, Execution>();

// ─── Tenant Isolation Guard ──────────────────────────────────
function assertTenantCtx(ctx: TenantContext): void {
  if (!ctx.tenantId || !ctx.workspaceId || !ctx.userId) {
    throw new Error(
      "[SECURITY] TenantContext is incomplete. tenantId, workspaceId, userId are required."
    );
  }
}

function tenantKey(tenantId: string, workspaceId: string, id: string): string {
  return `${tenantId}::${workspaceId}::${id}`;
}

// ─── Decision Repository ─────────────────────────────────────
export const DecisionRepository = {
  save(ctx: TenantContext, decision: DecisionRecord): void {
    assertTenantCtx(ctx);
    const key = tenantKey(ctx.tenantId, ctx.workspaceId, decision.decisionId);
    decisions.set(key, { ...decision });
  },

  findById(
    ctx: TenantContext,
    decisionId: string
  ): DecisionRecord | undefined {
    assertTenantCtx(ctx);
    const key = tenantKey(ctx.tenantId, ctx.workspaceId, decisionId);
    const decision = decisions.get(key);
    // RLS: ensure tenant isolation
    if (decision && decision.tenantId !== ctx.tenantId) {
      throw new Error("[SECURITY] Cross-tenant access denied.");
    }
    return decision;
  },

  findAll(ctx: TenantContext): DecisionRecord[] {
    assertTenantCtx(ctx);
    const results: DecisionRecord[] = [];
    for (const [key, decision] of decisions.entries()) {
      if (
        key.startsWith(`${ctx.tenantId}::${ctx.workspaceId}::`) &&
        decision.tenantId === ctx.tenantId &&
        decision.workspaceId === ctx.workspaceId
      ) {
        results.push(decision);
      }
    }
    return results.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  delete(ctx: TenantContext, decisionId: string): void {
    assertTenantCtx(ctx);
    const key = tenantKey(ctx.tenantId, ctx.workspaceId, decisionId);
    decisions.delete(key);
  },
};

// ─── Audit Repository ────────────────────────────────────────
export const AuditRepository = {
  append(event: AuditEvent): void {
    if (!event.tenantId || !event.workspaceId || !event.userId) {
      throw new Error("[SECURITY] Audit event missing tenant context.");
    }
    auditEvents.push(event);
  },

  findByEntity(
    ctx: TenantContext,
    entityId: string
  ): AuditEvent[] {
    assertTenantCtx(ctx);
    return auditEvents
      .filter(
        (e) =>
          e.tenantId === ctx.tenantId &&
          e.workspaceId === ctx.workspaceId &&
          e.entityId === entityId
      )
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  },

  findAll(ctx: TenantContext): AuditEvent[] {
    assertTenantCtx(ctx);
    return auditEvents
      .filter(
        (e) =>
          e.tenantId === ctx.tenantId && e.workspaceId === ctx.workspaceId
      )
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  },
};

// ─── Execution Repository ────────────────────────────────────
export const ExecutionRepository = {
  save(ctx: TenantContext, execution: Execution): void {
    assertTenantCtx(ctx);
    const key = tenantKey(
      ctx.tenantId,
      ctx.workspaceId,
      execution.executionId
    );
    executions.set(key, { ...execution });
  },

  findById(
    ctx: TenantContext,
    executionId: string
  ): Execution | undefined {
    assertTenantCtx(ctx);
    const key = tenantKey(ctx.tenantId, ctx.workspaceId, executionId);
    return executions.get(key);
  },

  findByDecision(ctx: TenantContext, decisionId: string): Execution[] {
    assertTenantCtx(ctx);
    const results: Execution[] = [];
    for (const [key, execution] of executions.entries()) {
      if (
        key.startsWith(`${ctx.tenantId}::${ctx.workspaceId}::`) &&
        execution.decisionId === decisionId
      ) {
        results.push(execution);
      }
    }
    return results.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },
};

// ─── Audit Helper ────────────────────────────────────────────
export function createAuditEvent(
  ctx: TenantContext,
  action: AuditEvent["action"],
  entityType: AuditEvent["entityType"],
  entityId: string,
  before?: Record<string, unknown>,
  after?: Record<string, unknown>,
  metadata?: Record<string, unknown>
): AuditEvent {
  return {
    eventId: generateId(),
    tenantId: ctx.tenantId,
    workspaceId: ctx.workspaceId,
    userId: ctx.userId,
    action,
    entityType,
    entityId,
    before,
    after,
    metadata,
    timestamp: new Date().toISOString(),
    requestId: ctx.requestId,
  };
}

// ─── Seed Demo Data ──────────────────────────────────────────
export function seedDemoData(ctx: TenantContext): void {
  const existing = DecisionRepository.findAll(ctx);
  if (existing.length > 0) return; // Already seeded

  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

  const demoDecisions: DecisionRecord[] = [
    {
      decisionId: "demo-001",
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title: "Expand to LATAM Market",
      objective:
        "Evaluate strategic expansion into Brazil and Mexico markets to capture 15% market share within 18 months.",
      impactLevel: "CRITICAL",
      riskScore: 72,
      decisionScore: 68,
      status: "BOARD_DELIBERATED",
      confidence: {
        raw: 0.71,
        calibrated: 0.68,
        effective: 0.65,
        factors: [
          { name: "Market Research", weight: 0.3, value: 0.75 },
          { name: "Financial Model", weight: 0.4, value: 0.65 },
          { name: "Team Readiness", weight: 0.3, value: 0.6 },
        ],
      },
      financialProjection: {
        expectedValue: 4200000,
        currency: "USD",
        timeHorizonMonths: 18,
        p05: 1200000,
        p50: 4200000,
        p95: 8500000,
      },
      reversibility: "PARTIALLY_REVERSIBLE",
      dependencies: ["Regulatory approval", "Local partnerships", "Hiring plan"],
      assumptions: [
        {
          assumptionId: "a-001",
          description: "Brazil regulatory approval within 6 months",
          validated: false,
          impact: "HIGH",
        },
        {
          assumptionId: "a-002",
          description: "Local partner network available",
          validated: true,
          impact: "CRITICAL",
        },
      ],
      mitigationPlan:
        "Phased entry: Brazil first, Mexico in month 9. Exit clause if KPIs not met by month 12.",
      initiatives: [
        {
          initiativeId: "i-001",
          title: "Brazil Market Entry",
          description: "Establish legal entity and hire country manager",
          status: "PENDING",
          priority: "HIGH",
          dueDate: new Date(Date.now() + 7776000000).toISOString(),
        },
        {
          initiativeId: "i-002",
          title: "Partner Network Development",
          description: "Identify and contract 3 strategic distribution partners",
          status: "IN_PROGRESS",
          priority: "HIGH",
        },
      ],
      riskMatrix: [
        {
          riskId: "r-001",
          description: "Currency devaluation risk",
          probability: 0.45,
          impact: "HIGH",
          riskLevel: "HIGH",
          mitigationStrategy: "Hedge 60% of projected revenue",
          residualRisk: 35,
        },
        {
          riskId: "r-002",
          description: "Regulatory compliance delays",
          probability: 0.6,
          impact: "CRITICAL",
          riskLevel: "CRITICAL",
          mitigationStrategy: "Engage local legal counsel from day 1",
          residualRisk: 40,
        },
      ],
      boardSummary: {
        boardRunId: "board-001",
        executedAt: yesterday,
        executedBy: ctx.userId,
        recommendation: "APPROVE",
        confidence: 0.72,
        synthesis:
          "The board recommends conditional approval with phased entry strategy. Financial projections are optimistic but achievable with proper risk mitigation. Key concern is regulatory timeline in Brazil.",
        memos: [
          {
            memoId: "m-001",
            agentRole: "CFO",
            content:
              "Financial model shows positive NPV at P50 scenario. However, P05 scenario shows significant downside. Recommend hedging strategy and milestone-based capital deployment.",
            stance: "FOR",
            keyPoints: [
              "Positive NPV at base case",
              "IRR of 28% over 18 months",
            ],
            concerns: ["Currency risk", "Working capital requirements"],
            timestamp: yesterday,
          },
          {
            memoId: "m-002",
            agentRole: "CRO",
            content:
              "Risk profile is elevated but manageable. Regulatory risk is the primary concern. Recommend mandatory legal review before capital commitment.",
            stance: "NEUTRAL",
            keyPoints: ["Risk matrix is comprehensive", "Mitigation plans exist"],
            concerns: ["Regulatory timeline uncertainty", "Political risk"],
            timestamp: yesterday,
          },
          {
            memoId: "m-003",
            agentRole: "DEVIL_ADVOCATE",
            content:
              "The market assumptions are based on 2022 data. LATAM market dynamics have shifted significantly. I challenge the 15% market share assumption as overly optimistic.",
            stance: "AGAINST",
            keyPoints: ["Data recency concern", "Competition underestimated"],
            concerns: ["Market share assumption", "Competitive landscape"],
            timestamp: yesterday,
          },
        ],
        dissents: [
          {
            agentRole: "DEVIL_ADVOCATE",
            reason: "Market share projections lack current data validation",
            severity: "MAJOR",
          },
        ],
      },
      auditTrail: [],
      createdAt: twoDaysAgo,
      updatedAt: yesterday,
    },
    {
      decisionId: "demo-002",
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title: "Acquire TechStartup XYZ",
      objective:
        "Acquire a Series A startup to accelerate AI capabilities and reduce 18-month development timeline.",
      impactLevel: "CRITICAL",
      riskScore: 85,
      decisionScore: 55,
      status: "RISK_ASSESSED",
      confidence: {
        raw: 0.52,
        calibrated: 0.48,
        effective: 0.45,
        factors: [
          { name: "Due Diligence", weight: 0.4, value: 0.5 },
          { name: "Integration Plan", weight: 0.3, value: 0.45 },
          { name: "Valuation Model", weight: 0.3, value: 0.55 },
        ],
      },
      financialProjection: {
        expectedValue: 12000000,
        currency: "USD",
        timeHorizonMonths: 24,
        p05: -2000000,
        p50: 12000000,
        p95: 28000000,
      },
      reversibility: "IRREVERSIBLE",
      dependencies: ["Board approval", "Legal due diligence", "Financing"],
      assumptions: [
        {
          assumptionId: "a-003",
          description: "Target company valuation at $8M is fair",
          validated: false,
          impact: "CRITICAL",
        },
      ],
      mitigationPlan: undefined,
      initiatives: [],
      riskMatrix: [
        {
          riskId: "r-003",
          description: "Integration failure risk",
          probability: 0.55,
          impact: "CRITICAL",
          riskLevel: "CRITICAL",
          mitigationStrategy: "Dedicated integration team + 90-day plan",
          residualRisk: 45,
        },
        {
          riskId: "r-004",
          description: "Key talent retention",
          probability: 0.7,
          impact: "HIGH",
          riskLevel: "HIGH",
          mitigationStrategy: "Retention packages for top 5 engineers",
          residualRisk: 40,
        },
      ],
      auditTrail: [],
      createdAt: yesterday,
      updatedAt: now,
    },
    {
      decisionId: "demo-003",
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title: "Launch Premium Tier Pricing",
      objective:
        "Introduce a $299/month enterprise tier to increase ARPU by 40% and improve unit economics.",
      impactLevel: "HIGH",
      riskScore: 38,
      decisionScore: 82,
      status: "SCORED",
      confidence: {
        raw: 0.84,
        calibrated: 0.81,
        effective: 0.79,
        factors: [
          { name: "Customer Research", weight: 0.35, value: 0.88 },
          { name: "Competitive Analysis", weight: 0.35, value: 0.82 },
          { name: "Revenue Model", weight: 0.3, value: 0.75 },
        ],
      },
      financialProjection: {
        expectedValue: 1800000,
        currency: "USD",
        timeHorizonMonths: 12,
        p05: 800000,
        p50: 1800000,
        p95: 3200000,
      },
      reversibility: "REVERSIBLE",
      dependencies: ["Product feature completion", "Sales team training"],
      assumptions: [
        {
          assumptionId: "a-004",
          description: "20% of current PRO users will upgrade",
          validated: true,
          impact: "HIGH",
        },
      ],
      mitigationPlan:
        "Grandfather existing customers for 6 months. Offer annual discount.",
      initiatives: [
        {
          initiativeId: "i-003",
          title: "Feature Gate Implementation",
          description: "Implement entitlement system for premium features",
          status: "IN_PROGRESS",
          priority: "HIGH",
        },
      ],
      riskMatrix: [
        {
          riskId: "r-005",
          description: "Customer churn from price increase",
          probability: 0.25,
          impact: "MEDIUM",
          riskLevel: "MEDIUM",
          mitigationStrategy: "Grandfather pricing + value communication",
          residualRisk: 15,
        },
      ],
      auditTrail: [],
      createdAt: twoDaysAgo,
      updatedAt: now,
    },
    {
      decisionId: "demo-004",
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title: "Hire VP of Sales",
      objective:
        "Hire a VP of Sales to build outbound motion and reach $5M ARR by end of year.",
      impactLevel: "HIGH",
      riskScore: 42,
      decisionScore: 75,
      status: "APPROVED",
      confidence: {
        raw: 0.78,
        calibrated: 0.76,
        effective: 0.74,
        factors: [
          { name: "Budget Availability", weight: 0.4, value: 0.85 },
          { name: "Candidate Pipeline", weight: 0.3, value: 0.7 },
          { name: "Revenue Impact Model", weight: 0.3, value: 0.72 },
        ],
      },
      reversibility: "REVERSIBLE",
      assumptions: [
        {
          assumptionId: "a-005",
          description: "VP can ramp in 90 days",
          validated: true,
          impact: "HIGH",
        },
      ],
      initiatives: [
        {
          initiativeId: "i-004",
          title: "Executive Search",
          description: "Engage headhunter and define role requirements",
          status: "DONE",
          priority: "HIGH",
        },
        {
          initiativeId: "i-005",
          title: "Onboarding Plan",
          description: "Create 30-60-90 day plan for VP Sales",
          status: "IN_PROGRESS",
          priority: "MEDIUM",
        },
      ],
      riskMatrix: [
        {
          riskId: "r-006",
          description: "Wrong hire risk",
          probability: 0.3,
          impact: "HIGH",
          riskLevel: "MEDIUM",
          mitigationStrategy: "Structured interview process + reference checks",
          residualRisk: 20,
        },
      ],
      auditTrail: [],
      createdAt: twoDaysAgo,
      updatedAt: yesterday,
    },
    {
      decisionId: "demo-005",
      tenantId: ctx.tenantId,
      workspaceId: ctx.workspaceId,
      createdBy: ctx.userId,
      title: "Migrate Infrastructure to AWS",
      objective:
        "Migrate from current hosting to AWS to improve reliability, scalability, and reduce costs by 30%.",
      impactLevel: "MEDIUM",
      riskScore: 55,
      decisionScore: 0,
      status: "DRAFT",
      confidence: {
        raw: 0.45,
        calibrated: 0.42,
        effective: 0.4,
        factors: [
          { name: "Technical Assessment", weight: 0.5, value: 0.45 },
          { name: "Cost Analysis", weight: 0.5, value: 0.4 },
        ],
      },
      assumptions: [],
      initiatives: [],
      riskMatrix: [],
      auditTrail: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const decision of demoDecisions) {
    DecisionRepository.save(ctx, decision);
  }
}
