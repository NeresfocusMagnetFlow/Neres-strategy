// ============================================================
// Neres Boardroom™ — Board Mode Engine
// Multi-agent AI deliberation for strategic decisions
// ============================================================

import type {
  DecisionRecord,
  BoardSummary,
  BoardMemo,
  BoardDissent,
  BoardAgentRole,
} from "@/lib/types/domain";
import { generateId } from "@/lib/utils";

// ─── Agent Personas ──────────────────────────────────────────
interface AgentPersona {
  role: BoardAgentRole;
  title: string;
  focus: string;
  biases: string[];
}

const BOARD_AGENTS: AgentPersona[] = [
  {
    role: "CFO",
    title: "Chief Financial Officer",
    focus: "Financial viability, ROI, cash flow, unit economics",
    biases: ["Conservative on projections", "Prefers reversible investments"],
  },
  {
    role: "CRO",
    title: "Chief Risk Officer",
    focus: "Risk identification, mitigation, compliance, tail risks",
    biases: ["Risk-averse", "Requires mitigation plans"],
  },
  {
    role: "COO",
    title: "Chief Operating Officer",
    focus: "Execution feasibility, resource requirements, operational impact",
    biases: ["Pragmatic", "Focuses on implementation complexity"],
  },
  {
    role: "LEGAL",
    title: "General Counsel",
    focus: "Legal exposure, regulatory compliance, contractual risks",
    biases: ["Conservative", "Flags regulatory uncertainty"],
  },
  {
    role: "STRATEGY",
    title: "Chief Strategy Officer",
    focus: "Strategic alignment, competitive positioning, long-term value",
    biases: ["Growth-oriented", "Considers market dynamics"],
  },
  {
    role: "DEVIL_ADVOCATE",
    title: "Devil's Advocate",
    focus: "Challenging assumptions, identifying blind spots, stress-testing",
    biases: ["Contrarian", "Questions all assumptions"],
  },
];

// ─── Board Deliberation Engine ───────────────────────────────
export function runBoardDeliberation(
  decision: DecisionRecord,
  executedBy: string
): BoardSummary {
  const boardRunId = generateId();
  const executedAt = new Date().toISOString();

  const memos: BoardMemo[] = [];
  const dissents: BoardDissent[] = [];

  // Generate memos for each agent
  for (const agent of BOARD_AGENTS) {
    const memo = generateAgentMemo(agent, decision);
    memos.push(memo);

    // Check for dissents
    if (memo.stance === "AGAINST") {
      dissents.push({
        agentRole: agent.role,
        reason: memo.concerns[0] ?? "Fundamental disagreement with proposal",
        severity: determineDisssentSeverity(decision, agent.role),
      });
    }
  }

  // Generate synthesis
  const synthesis = generateSynthesis(decision, memos);
  const recommendation = determineRecommendation(decision, memos);
  const confidence = calculateBoardConfidence(decision, memos);

  return {
    boardRunId,
    executedAt,
    executedBy,
    memos,
    synthesis,
    recommendation,
    dissents,
    confidence,
  };
}

// ─── Agent Memo Generation ───────────────────────────────────
function generateAgentMemo(
  agent: AgentPersona,
  decision: DecisionRecord
): BoardMemo {
  const { role, title } = agent;
  const { impactLevel, riskScore, decisionScore, confidence, financialProjection } = decision;

  let content = "";
  let stance: BoardMemo["stance"] = "NEUTRAL";
  const keyPoints: string[] = [];
  const concerns: string[] = [];

  switch (role) {
    case "CFO": {
      const hasFinancials = !!financialProjection;
      const p50 = financialProjection?.p50 ?? 0;
      const p05 = financialProjection?.p05 ?? 0;

      if (hasFinancials && p50 > 0 && p05 > -p50 * 0.3) {
        stance = "FOR";
        content = `From a financial perspective, this decision presents a compelling case. The P50 scenario of ${formatCurrency(p50)} demonstrates positive expected value with manageable downside risk. The financial model supports proceeding with appropriate capital controls.`;
        keyPoints.push(`Positive NPV at base case (P50: ${formatCurrency(p50)})`);
        keyPoints.push("Downside risk within acceptable parameters");
        if (p05 < 0) concerns.push(`Negative P05 scenario (${formatCurrency(p05)}) requires contingency planning`);
      } else if (hasFinancials && p50 > 0) {
        stance = "NEUTRAL";
        content = `The financial projections show positive expected value, but the downside scenario is concerning. I recommend proceeding with milestone-based capital deployment and clear exit criteria.`;
        keyPoints.push("Positive expected value at base case");
        concerns.push("Significant downside risk in pessimistic scenario");
        concerns.push("Recommend milestone-based capital deployment");
      } else {
        stance = "AGAINST";
        content = `Without adequate financial projections or with negative expected value, I cannot support this decision from a financial governance standpoint. The risk-adjusted return does not meet our investment criteria.`;
        concerns.push("Insufficient financial modeling");
        concerns.push("Risk-adjusted return below threshold");
      }
      break;
    }

    case "CRO": {
      const highRisks = decision.riskMatrix.filter(
        (r) => r.riskLevel === "HIGH" || r.riskLevel === "CRITICAL"
      );
      const hasMitigation = !!decision.mitigationPlan;

      if (riskScore > 70) {
        stance = hasMitigation ? "NEUTRAL" : "AGAINST";
        content = `Risk profile is elevated at ${riskScore}/100. ${highRisks.length} high/critical risks identified. ${hasMitigation ? "Mitigation plan exists but requires strengthening." : "No mitigation plan is a critical governance gap."}`;
        concerns.push(`Risk score of ${riskScore} exceeds acceptable threshold`);
        if (!hasMitigation) concerns.push("Missing mitigation plan — BLOCK condition");
        if (highRisks.length > 0) concerns.push(`${highRisks.length} unmitigated high/critical risks`);
      } else if (riskScore > 40) {
        stance = "NEUTRAL";
        content = `Risk profile is moderate. The identified risks are manageable with proper mitigation. I recommend quarterly risk reviews and clear escalation triggers.`;
        keyPoints.push("Risk profile within acceptable range");
        keyPoints.push("Mitigation strategies are adequate");
        concerns.push("Recommend quarterly risk review cadence");
      } else {
        stance = "FOR";
        content = `Risk profile is favorable at ${riskScore}/100. The decision demonstrates good risk awareness with appropriate mitigation strategies. From a risk governance perspective, this decision is well-structured.`;
        keyPoints.push(`Low risk score: ${riskScore}/100`);
        keyPoints.push("Comprehensive risk mitigation in place");
      }
      break;
    }

    case "COO": {
      const initiatives = decision.initiatives;
      const hasInitiatives = initiatives.length > 0;
      const hasOwners = initiatives.some((i) => i.owner);

      if (hasInitiatives && hasOwners) {
        stance = "FOR";
        content = `Operationally, this decision is well-structured with ${initiatives.length} defined initiatives and clear ownership. Execution risk is manageable with the proposed plan.`;
        keyPoints.push(`${initiatives.length} initiatives with defined ownership`);
        keyPoints.push("Execution plan is actionable");
      } else if (hasInitiatives) {
        stance = "NEUTRAL";
        content = `The initiative plan exists but lacks clear ownership assignments. I recommend assigning DRIs (Directly Responsible Individuals) before proceeding.`;
        keyPoints.push("Initiative structure is in place");
        concerns.push("Missing ownership assignments for initiatives");
        concerns.push("Recommend DRI assignment before execution");
      } else {
        stance = "AGAINST";
        content = `No execution plan has been defined. A decision of this magnitude requires a clear operational roadmap with milestones, owners, and success metrics.`;
        concerns.push("No execution plan defined");
        concerns.push("Cannot assess operational feasibility without initiatives");
      }
      break;
    }

    case "LEGAL": {
      const isIrreversible = decision.reversibility === "IRREVERSIBLE";
      const isCritical = impactLevel === "CRITICAL";

      if (isIrreversible && isCritical) {
        stance = "NEUTRAL";
        content = `This irreversible, critical-impact decision requires thorough legal review. I recommend engaging external counsel for regulatory compliance assessment before final approval.`;
        keyPoints.push("Legal review initiated");
        concerns.push("Irreversible nature requires contractual safeguards");
        concerns.push("Regulatory compliance assessment required");
      } else if (decision.dependencies?.some(d => d.toLowerCase().includes("regulat"))) {
        stance = "NEUTRAL";
        content = `Regulatory dependencies identified. Legal team must validate compliance requirements and timeline before capital commitment.`;
        keyPoints.push("Regulatory pathway identified");
        concerns.push("Regulatory approval timeline is uncertain");
      } else {
        stance = "FOR";
        content = `From a legal perspective, no significant compliance barriers identified. Standard contractual protections should be sufficient. Recommend standard legal review before execution.`;
        keyPoints.push("No major legal barriers identified");
        keyPoints.push("Standard contractual protections adequate");
      }
      break;
    }

    case "STRATEGY": {
      const score = decisionScore;
      const conf = confidence.effective;

      if (score >= 65 && conf >= 0.6) {
        stance = "FOR";
        content = `Strategically, this decision aligns with our growth objectives and demonstrates strong expected value. The confidence level supports proceeding. This is the type of bold, calculated move that creates competitive advantage.`;
        keyPoints.push("Strong strategic alignment");
        keyPoints.push(`Decision score of ${score} indicates high strategic value`);
        keyPoints.push("Competitive positioning improved");
      } else if (score >= 40) {
        stance = "NEUTRAL";
        content = `The strategic case is present but not compelling. I recommend strengthening the strategic rationale and ensuring alignment with our 3-year roadmap before proceeding.`;
        keyPoints.push("Strategic alignment exists");
        concerns.push("Strategic case needs strengthening");
        concerns.push("Alignment with 3-year roadmap unclear");
      } else {
        stance = "AGAINST";
        content = `The strategic rationale is insufficient. A decision score of ${score} suggests this does not meet our strategic investment criteria. I recommend deferring until the strategic case is stronger.`;
        concerns.push(`Low decision score (${score}) below strategic threshold`);
        concerns.push("Strategic rationale insufficient");
      }
      break;
    }

    case "DEVIL_ADVOCATE": {
      const unvalidatedAssumptions = decision.assumptions.filter(
        (a) => !a.validated
      );
      const hasUnvalidated = unvalidatedAssumptions.length > 0;

      if (hasUnvalidated) {
        stance = "AGAINST";
        content = `I challenge the foundational assumptions of this decision. ${unvalidatedAssumptions.length} assumption(s) remain unvalidated, including: "${unvalidatedAssumptions[0]?.description}". We are building on sand. The confidence level may be artificially inflated.`;
        concerns.push(`${unvalidatedAssumptions.length} unvalidated assumption(s)`);
        concerns.push("Confidence may be overestimated");
        concerns.push("Recommend assumption validation sprint before proceeding");
      } else if (riskScore > 60) {
        stance = "NEUTRAL";
        content = `While assumptions are validated, I note that the risk profile is elevated. Have we stress-tested the worst-case scenario? What happens if our primary risk materializes simultaneously with a market downturn?`;
        keyPoints.push("Assumptions are validated");
        concerns.push("Stress-test worst-case scenario not documented");
        concerns.push("Correlation risk between identified risks not assessed");
      } else {
        stance = "NEUTRAL";
        content = `I've stress-tested this decision and while the case is solid, I want to flag: what is our exit strategy if the primary objective is not met by month 6? Ensure the team has a clear pivot plan.`;
        keyPoints.push("Decision withstands stress-testing");
        concerns.push("Exit strategy and pivot plan should be documented");
      }
      break;
    }
  }

  return {
    memoId: generateId(),
    agentRole: role,
    content,
    stance,
    keyPoints,
    concerns,
    timestamp: new Date().toISOString(),
  };
}

// ─── Synthesis Generation ────────────────────────────────────
function generateSynthesis(
  decision: DecisionRecord,
  memos: BoardMemo[]
): string {
  const forCount = memos.filter((m) => m.stance === "FOR").length;
  const againstCount = memos.filter((m) => m.stance === "AGAINST").length;
  const neutralCount = memos.filter((m) => m.stance === "NEUTRAL").length;

  const allConcerns = memos.flatMap((m) => m.concerns).slice(0, 3);
  const allKeyPoints = memos.flatMap((m) => m.keyPoints).slice(0, 3);

  const sentiment =
    forCount > againstCount + neutralCount
      ? "favorable"
      : againstCount > forCount
      ? "unfavorable"
      : "mixed";

  return `Board deliberation on "${decision.title}" concluded with a ${sentiment} assessment. ` +
    `${forCount} board members voted FOR, ${againstCount} AGAINST, and ${neutralCount} NEUTRAL. ` +
    `\n\nKey strengths identified: ${allKeyPoints.join("; ")}. ` +
    `\n\nPrimary concerns: ${allConcerns.join("; ")}. ` +
    `\n\nThe board ${sentiment === "favorable" ? "recommends proceeding with the outlined conditions and risk mitigations" : sentiment === "unfavorable" ? "recommends deferring until key concerns are addressed" : "recommends conditional approval pending resolution of identified concerns"}.`;
}

function determineRecommendation(
  decision: DecisionRecord,
  memos: BoardMemo[]
): BoardSummary["recommendation"] {
  const forCount = memos.filter((m) => m.stance === "FOR").length;
  const againstCount = memos.filter((m) => m.stance === "AGAINST").length;

  if (decision.riskScore > 80 && !decision.mitigationPlan) return "REJECT";
  if (decision.confidence.effective < 0.3) return "DEFER";
  if (forCount >= 4) return "APPROVE";
  if (againstCount >= 3) return "REJECT";
  if (decision.impactLevel === "CRITICAL" && againstCount >= 2) return "ESCALATE";
  return "APPROVE";
}

function calculateBoardConfidence(
  decision: DecisionRecord,
  memos: BoardMemo[]
): number {
  const forCount = memos.filter((m) => m.stance === "FOR").length;
  const totalAgents = memos.length;
  const voteConfidence = forCount / totalAgents;

  const decisionConfidence = decision.confidence.effective;
  const riskFactor = 1 - decision.riskScore / 200; // 0.5–1.0

  return Math.min(0.95, (voteConfidence * 0.4 + decisionConfidence * 0.4 + riskFactor * 0.2));
}

function determineDisssentSeverity(
  decision: DecisionRecord,
  role: BoardAgentRole
): BoardDissent["severity"] {
  if (role === "CRO" && decision.riskScore > 70) return "CRITICAL";
  if (role === "CFO" && !decision.financialProjection) return "MAJOR";
  if (role === "DEVIL_ADVOCATE") return "MAJOR";
  return "MINOR";
}

// ─── Helpers ─────────────────────────────────────────────────
function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1000) {
    return `$${(value / 1000).toFixed(0)}K`;
  }
  return `$${value.toFixed(0)}`;
}

// ─── Agent Role Labels ───────────────────────────────────────
export const AGENT_LABELS: Record<BoardAgentRole, { title: string; icon: string; color: string }> = {
  CFO: { title: "CFO", icon: "💰", color: "text-emerald-400" },
  CRO: { title: "CRO", icon: "🛡️", color: "text-red-400" },
  COO: { title: "COO", icon: "⚙️", color: "text-blue-400" },
  LEGAL: { title: "Legal", icon: "⚖️", color: "text-purple-400" },
  STRATEGY: { title: "Strategy", icon: "🎯", color: "text-amber-400" },
  DEVIL_ADVOCATE: { title: "Devil's Advocate", icon: "😈", color: "text-orange-400" },
};

export const STANCE_LABELS: Record<BoardMemo["stance"], { label: string; color: string; bg: string }> = {
  FOR: { label: "For", color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/20" },
  AGAINST: { label: "Against", color: "text-red-400", bg: "bg-red-400/10 border-red-400/20" },
  NEUTRAL: { label: "Neutral", color: "text-amber-400", bg: "bg-amber-400/10 border-amber-400/20" },
  ABSTAIN: { label: "Abstain", color: "text-slate-400", bg: "bg-slate-400/10 border-slate-400/20" },
};
