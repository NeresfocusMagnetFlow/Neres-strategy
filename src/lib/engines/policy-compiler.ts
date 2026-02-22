// ============================================================
// Neres Boardroom™ — Policy Compiler (Governance Layer)
// Policy-as-Code for strategic decision governance
// ============================================================

import type {
  DecisionRecord,
  PolicyRule,
  PolicyCompileResult,
  PolicyViolation,
} from "@/lib/types/domain";

// ─── Policy Rules ────────────────────────────────────────────
export const GOVERNANCE_POLICIES: PolicyRule[] = [
  {
    ruleId: "POL-001",
    name: "Risk Required for High Impact",
    description:
      "Decisions with HIGH or CRITICAL impact must have a risk assessment.",
    severity: "BLOCK",
    condition: (d) => {
      if (d.impactLevel !== "HIGH" && d.impactLevel !== "CRITICAL") return false;
      return d.riskMatrix.length === 0;
    },
  },
  {
    ruleId: "POL-002",
    name: "Irreversible Requires Board",
    description:
      "Irreversible decisions must go through Board Mode deliberation.",
    severity: "BLOCK",
    condition: (d) => {
      if (d.reversibility !== "IRREVERSIBLE") return false;
      return !d.boardSummary;
    },
  },
  {
    ruleId: "POL-003",
    name: "Low Confidence Requires Escalation",
    description:
      "Decisions with effective confidence below 40% require escalation or board review.",
    severity: "SOFT_BLOCK",
    condition: (d) => {
      return (d.confidence?.effective ?? 1) < 0.4;
    },
  },
  {
    ruleId: "POL-004",
    name: "Mitigation Required for High Risk",
    description:
      "Decisions with risk score above 70 must have a mitigation plan.",
    severity: "BLOCK",
    condition: (d) => {
      return d.riskScore > 70 && !d.mitigationPlan;
    },
  },
  {
    ruleId: "POL-005",
    name: "No Export Without Audit Summary",
    description:
      "Documents cannot be exported without a complete audit trail.",
    severity: "BLOCK",
    condition: (d) => {
      return d.auditTrail.length === 0;
    },
  },
  {
    ruleId: "POL-006",
    name: "Critical Assumptions Must Be Validated",
    description:
      "CRITICAL-impact assumptions must be validated before approval.",
    severity: "SOFT_BLOCK",
    condition: (d) => {
      const unvalidatedCritical = d.assumptions.filter(
        (a) => !a.validated && a.impact === "CRITICAL"
      );
      return unvalidatedCritical.length > 0;
    },
  },
  {
    ruleId: "POL-007",
    name: "Score Required for Approval",
    description: "Decision must have a calculated score before approval.",
    severity: "BLOCK",
    condition: (d) => {
      return d.decisionScore === 0 && d.status !== "DRAFT";
    },
  },
  {
    ruleId: "POL-008",
    name: "Board Recommended for Critical Impact",
    description:
      "CRITICAL impact decisions are strongly recommended to go through Board Mode.",
    severity: "WARN",
    condition: (d) => {
      return d.impactLevel === "CRITICAL" && !d.boardSummary;
    },
  },
  {
    ruleId: "POL-009",
    name: "Financial Projection Recommended",
    description:
      "HIGH and CRITICAL impact decisions should include financial projections.",
    severity: "WARN",
    condition: (d) => {
      return (
        (d.impactLevel === "HIGH" || d.impactLevel === "CRITICAL") &&
        !d.financialProjection
      );
    },
  },
  {
    ruleId: "POL-010",
    name: "Objective Must Be Defined",
    description: "All decisions must have a clear objective statement.",
    severity: "BLOCK",
    condition: (d) => {
      return !d.objective || d.objective.trim().length < 20;
    },
  },
];

// ─── Policy Compiler ─────────────────────────────────────────
export function compileDecisionPolicies(
  decision: DecisionRecord
): PolicyCompileResult {
  const violations: PolicyViolation[] = [];
  const warnings: PolicyViolation[] = [];

  for (const policy of GOVERNANCE_POLICIES) {
    try {
      const violated = policy.condition(decision);
      if (violated) {
        const violation: PolicyViolation = {
          ruleId: policy.ruleId,
          ruleName: policy.name,
          severity: policy.severity,
          message: policy.description,
        };

        if (policy.severity === "BLOCK" || policy.severity === "SOFT_BLOCK") {
          violations.push(violation);
        } else {
          warnings.push(violation);
        }
      }
    } catch {
      // Policy evaluation error — treat as warning
      warnings.push({
        ruleId: policy.ruleId,
        ruleName: policy.name,
        severity: "WARN",
        message: `Policy evaluation error: ${policy.name}`,
      });
    }
  }

  const hardBlocks = violations.filter((v) => v.severity === "BLOCK");
  const canApprove = hardBlocks.length === 0;

  const requiresBoard =
    decision.reversibility === "IRREVERSIBLE" ||
    decision.impactLevel === "CRITICAL" ||
    (decision.confidence?.effective ?? 1) < 0.4;

  return {
    passed: violations.length === 0,
    violations,
    warnings,
    canApprove,
    requiresBoard,
  };
}

// ─── Pre-Approval Gate ───────────────────────────────────────
export function runApprovalGate(
  decision: DecisionRecord
): PolicyCompileResult & { blockedBy: string[] } {
  const result = compileDecisionPolicies(decision);
  const blockedBy = result.violations
    .filter((v) => v.severity === "BLOCK")
    .map((v) => v.ruleName);

  return { ...result, blockedBy };
}

// ─── Policy Summary ──────────────────────────────────────────
export function getPolicySummary(result: PolicyCompileResult): {
  status: "GREEN" | "YELLOW" | "RED";
  label: string;
  description: string;
} {
  const hardBlocks = result.violations.filter((v) => v.severity === "BLOCK");
  const softBlocks = result.violations.filter(
    (v) => v.severity === "SOFT_BLOCK"
  );

  if (hardBlocks.length > 0) {
    return {
      status: "RED",
      label: "Blocked",
      description: `${hardBlocks.length} policy violation(s) must be resolved before approval.`,
    };
  }

  if (softBlocks.length > 0 || result.warnings.length > 0) {
    return {
      status: "YELLOW",
      label: "Caution",
      description: `${softBlocks.length + result.warnings.length} item(s) require attention.`,
    };
  }

  return {
    status: "GREEN",
    label: "Compliant",
    description: "All governance policies satisfied. Ready for approval.",
  };
}
