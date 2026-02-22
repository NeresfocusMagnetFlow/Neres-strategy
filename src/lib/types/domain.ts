// ============================================================
// Neres Boardroom™ — Core Domain Types
// DDD Aggregates, Value Objects, Domain Events
// ============================================================

// ─── Tenant Context ─────────────────────────────────────────
export interface TenantContext {
  tenantId: string;
  workspaceId: string;
  userId: string;
  roles: UserRole[];
  planTier: PlanTier;
  entitlements: Entitlement[];
  requestId: string;
}

export type UserRole = "OWNER" | "EXEC" | "MANAGER" | "VIEWER";
export type PlanTier = "FREE" | "PRO" | "ENTERPRISE";

export interface Entitlement {
  feature: string;
  limit?: number;
  used?: number;
}

// ─── Decision Status Workflow ────────────────────────────────
export type DecisionStatus =
  | "DRAFT"
  | "STRUCTURED"
  | "RISK_ASSESSED"
  | "SCORED"
  | "BOARD_DELIBERATED"
  | "APPROVED"
  | "ARCHIVED";

export type ImpactLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Reversibility = "REVERSIBLE" | "PARTIALLY_REVERSIBLE" | "IRREVERSIBLE";

// ─── Aggregate: DecisionRecord ───────────────────────────────
export interface DecisionRecord {
  decisionId: string;
  tenantId: string;
  workspaceId: string;
  createdBy: string;

  // Core fields (required)
  title: string;
  objective: string;
  impactLevel: ImpactLevel;
  riskScore: number; // 0–100
  decisionScore: number; // 0–100 (mathematical)

  // Status workflow
  status: DecisionStatus;

  // Confidence
  confidence: ConfidenceModel;

  // Nice-to-have fields
  financialProjection?: FinancialProjection;
  reversibility?: Reversibility;
  dependencies?: string[];
  assumptions: Assumption[];
  mitigationPlan?: string;

  // Sub-aggregates
  initiatives: Initiative[];
  riskMatrix: RiskEntry[];
  boardSummary?: BoardSummary;

  // Audit
  auditTrail: AuditEvent[];
  createdAt: string;
  updatedAt: string;
}

// ─── Value Objects ───────────────────────────────────────────
export interface ConfidenceModel {
  raw: number; // 0–1
  calibrated: number; // 0–1 (adjusted)
  effective: number; // 0–1 (final)
  factors: ConfidenceFactor[];
}

export interface ConfidenceFactor {
  name: string;
  weight: number;
  value: number;
}

export interface FinancialProjection {
  expectedValue: number;
  currency: string;
  timeHorizonMonths: number;
  p05?: number;
  p50?: number;
  p95?: number;
}

export interface Assumption {
  assumptionId: string;
  description: string;
  validated: boolean;
  impact: ImpactLevel;
}

export interface Initiative {
  initiativeId: string;
  title: string;
  description: string;
  owner?: string;
  dueDate?: string;
  status: "PENDING" | "IN_PROGRESS" | "DONE" | "BLOCKED";
  priority: "LOW" | "MEDIUM" | "HIGH";
}

export interface RiskEntry {
  riskId: string;
  description: string;
  probability: number; // 0–1
  impact: ImpactLevel;
  riskLevel: RiskLevel;
  mitigationStrategy?: string;
  residualRisk?: number; // 0–100
}

// ─── Board Mode ──────────────────────────────────────────────
export interface BoardSummary {
  boardRunId: string;
  executedAt: string;
  executedBy: string;
  memos: BoardMemo[];
  synthesis: string;
  recommendation: "APPROVE" | "REJECT" | "DEFER" | "ESCALATE";
  dissents: BoardDissent[];
  confidence: number; // 0–1
}

export interface BoardMemo {
  memoId: string;
  agentRole: BoardAgentRole;
  content: string;
  stance: "FOR" | "AGAINST" | "NEUTRAL" | "ABSTAIN";
  keyPoints: string[];
  concerns: string[];
  timestamp: string;
}

export interface BoardDissent {
  agentRole: BoardAgentRole;
  reason: string;
  severity: "MINOR" | "MAJOR" | "CRITICAL";
}

export type BoardAgentRole =
  | "CFO" // Financial analysis
  | "CRO" // Risk officer
  | "COO" // Operations
  | "LEGAL" // Legal/compliance
  | "STRATEGY" // Strategic advisor
  | "DEVIL_ADVOCATE"; // Challenges assumptions

// ─── Aggregate: Execution (Orchestration) ───────────────────
export interface Execution {
  executionId: string;
  tenantId: string;
  workspaceId: string;
  userId: string;
  recipeId: string;
  decisionId?: string;
  status: ExecutionStatus;
  steps: ExecutionStep[];
  timeline: ExecutionTimeline;
  costEstimate?: CostEstimate;
  createdAt: string;
  updatedAt: string;
}

export type ExecutionStatus =
  | "PENDING"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED";

export interface ExecutionStep {
  stepId: string;
  name: string;
  status: ExecutionStatus;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
}

export interface ExecutionTimeline {
  startedAt: string;
  completedAt?: string;
  totalDurationMs?: number;
}

export interface CostEstimate {
  tokensUsed: number;
  estimatedCostUsd: number;
  modelUsed: string;
}

// ─── Audit BC ────────────────────────────────────────────────
export interface AuditEvent {
  eventId: string;
  tenantId: string;
  workspaceId: string;
  userId: string;
  action: AuditAction;
  entityType: "DECISION" | "EXECUTION" | "WORKSPACE" | "USER";
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  timestamp: string;
  requestId: string;
}

export type AuditAction =
  | "DECISION_CREATED"
  | "DECISION_STRUCTURED"
  | "RISK_ASSESSED"
  | "DECISION_SCORED"
  | "BOARD_DELIBERATION_REQUESTED"
  | "BOARD_DELIBERATION_COMPLETED"
  | "DECISION_APPROVED"
  | "DECISION_ARCHIVED"
  | "SCORE_OVERRIDDEN"
  | "RISK_OVERRIDDEN"
  | "DOCUMENT_EXPORTED"
  | "POLICY_BLOCKED"
  | "POLICY_WARNED";

// ─── Domain Events ───────────────────────────────────────────
export interface DomainEvent {
  eventId: string;
  eventType: string;
  tenantId: string;
  workspaceId: string;
  userId: string;
  timestamp: string;
  payload: Record<string, unknown>;
}

// ─── Policy Engine ───────────────────────────────────────────
export type PolicySeverity = "BLOCK" | "SOFT_BLOCK" | "WARN" | "INFO";

export interface PolicyRule {
  ruleId: string;
  name: string;
  description: string;
  severity: PolicySeverity;
  condition: (decision: DecisionRecord) => boolean;
}

export interface PolicyCompileResult {
  passed: boolean;
  violations: PolicyViolation[];
  warnings: PolicyViolation[];
  canApprove: boolean;
  requiresBoard: boolean;
}

export interface PolicyViolation {
  ruleId: string;
  ruleName: string;
  severity: PolicySeverity;
  message: string;
}

// ─── Dashboard / Read Models ─────────────────────────────────
export interface WarRoomSnapshot {
  tenantId: string;
  workspaceId: string;
  generatedAt: string;
  decisionReadiness: ReadinessStatus;
  activeDecisions: DecisionCard[];
  topRisks: RiskEntry[];
  portfolioSnapshot: PortfolioSnapshot;
  agentHealth: AgentHealth;
  confidenceSummary: ConfidenceSummary;
}

export type ReadinessStatus = "GREEN" | "YELLOW" | "RED";

export interface DecisionCard {
  decisionId: string;
  title: string;
  status: DecisionStatus;
  impactLevel: ImpactLevel;
  decisionScore: number;
  riskScore: number;
  confidence: number;
  readiness: ReadinessStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioSnapshot {
  totalDecisions: number;
  byStatus: Record<DecisionStatus, number>;
  avgScore: number;
  avgRisk: number;
  totalExpectedValue?: number;
}

export interface AgentHealth {
  status: ReadinessStatus;
  boardRunsToday: number;
  boardRunsLimit: number;
  avgConfidence: number;
  lastRunAt?: string;
}

export interface ConfidenceSummary {
  overall: number;
  trend: "UP" | "DOWN" | "STABLE";
  lowConfidenceDecisions: number;
}

// ─── Monte Carlo ─────────────────────────────────────────────
export interface MonteCarloResult {
  simulations: number;
  p05: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  mean: number;
  stdDev: number;
  probabilityOfSuccess: number;
  riskAdjustedValue: number;
}

export interface SensitivityResult {
  variable: string;
  baseValue: number;
  lowValue: number;
  highValue: number;
  impact: number; // % change in outcome
  elasticity: number;
}
