// ============================================================
// Neres Boardroom™ — Decision Score Engine
// Mathematical scoring for strategic decisions
// ============================================================

import type {
  DecisionRecord,
  ImpactLevel,
  RiskLevel,
  ConfidenceModel,
  MonteCarloResult,
  SensitivityResult,
} from "@/lib/types/domain";
import { clampScore } from "@/lib/utils";

// ─── Impact Weights ──────────────────────────────────────────
const IMPACT_WEIGHTS: Record<ImpactLevel, number> = {
  LOW: 0.25,
  MEDIUM: 0.5,
  HIGH: 0.75,
  CRITICAL: 1.0,
};

const RISK_WEIGHTS: Record<RiskLevel, number> = {
  LOW: 0.1,
  MEDIUM: 0.35,
  HIGH: 0.65,
  CRITICAL: 0.9,
};

// ─── Decision Score Calculation ──────────────────────────────
export interface ScoreComponents {
  impactScore: number; // 0–100
  riskPenalty: number; // 0–100 (subtracted)
  confidenceMultiplier: number; // 0–1
  reversibilityBonus: number; // 0–10
  assumptionPenalty: number; // 0–20
  financialScore: number; // 0–20
  finalScore: number; // 0–100
}

export function calculateDecisionScore(
  decision: Partial<DecisionRecord>
): ScoreComponents {
  // 1. Impact Score (0–40 points)
  const impactWeight = IMPACT_WEIGHTS[decision.impactLevel ?? "MEDIUM"];
  const impactScore = impactWeight * 40;

  // 2. Risk Penalty (0–30 points deducted)
  const avgRiskLevel = calculateAverageRiskLevel(decision);
  const riskPenalty = avgRiskLevel * 30;

  // 3. Confidence Multiplier (0.5–1.0)
  const confidence = decision.confidence?.effective ?? 0.5;
  const confidenceMultiplier = 0.5 + confidence * 0.5;

  // 4. Reversibility Bonus (0–10 points)
  let reversibilityBonus = 0;
  if (decision.reversibility === "REVERSIBLE") reversibilityBonus = 10;
  else if (decision.reversibility === "PARTIALLY_REVERSIBLE")
    reversibilityBonus = 5;

  // 5. Assumption Penalty (0–20 points deducted)
  const assumptions = decision.assumptions ?? [];
  const unvalidatedCritical = assumptions.filter(
    (a) => !a.validated && (a.impact === "CRITICAL" || a.impact === "HIGH")
  ).length;
  const assumptionPenalty = Math.min(20, unvalidatedCritical * 7);

  // 6. Financial Score (0–20 points)
  let financialScore = 0;
  if (decision.financialProjection) {
    const { p50, p05 } = decision.financialProjection;
    if (p50 && p05) {
      // Positive expected value with acceptable downside
      if (p50 > 0 && p05 > -p50 * 0.5) {
        financialScore = 20;
      } else if (p50 > 0) {
        financialScore = 12;
      } else {
        financialScore = 0;
      }
    } else if (p50 && p50 > 0) {
      financialScore = 10;
    }
  }

  // Final Score Calculation
  const rawScore =
    (impactScore - riskPenalty + reversibilityBonus - assumptionPenalty + financialScore) *
    confidenceMultiplier;

  const finalScore = clampScore(rawScore);

  return {
    impactScore,
    riskPenalty,
    confidenceMultiplier,
    reversibilityBonus,
    assumptionPenalty,
    financialScore,
    finalScore,
  };
}

function calculateAverageRiskLevel(
  decision: Partial<DecisionRecord>
): number {
  const risks = decision.riskMatrix ?? [];
  if (risks.length === 0) {
    // Default risk based on impact
    const impactWeight = IMPACT_WEIGHTS[decision.impactLevel ?? "MEDIUM"];
    return impactWeight * 0.5;
  }

  const totalRisk = risks.reduce((sum, risk) => {
    return sum + RISK_WEIGHTS[risk.riskLevel] * risk.probability;
  }, 0);

  return Math.min(1, totalRisk / risks.length);
}

// ─── Risk Score Calculation ──────────────────────────────────
export function calculateRiskScore(
  decision: Partial<DecisionRecord>
): number {
  const risks = decision.riskMatrix ?? [];
  if (risks.length === 0) {
    const impactWeight = IMPACT_WEIGHTS[decision.impactLevel ?? "MEDIUM"];
    return clampScore(impactWeight * 50);
  }

  let totalRiskScore = 0;
  for (const risk of risks) {
    const impactWeight = IMPACT_WEIGHTS[risk.impact];
    const riskWeight = RISK_WEIGHTS[risk.riskLevel];
    const riskScore = impactWeight * riskWeight * risk.probability * 100;
    totalRiskScore += riskScore;
  }

  // Normalize by number of risks (but cap at 100)
  const avgRisk = totalRiskScore / risks.length;
  return clampScore(avgRisk);
}

// ─── Confidence Calibration ──────────────────────────────────
export function calibrateConfidence(
  decision: Partial<DecisionRecord>
): ConfidenceModel {
  const factors = decision.confidence?.factors ?? [];

  if (factors.length === 0) {
    // Default confidence based on available data
    const hasFinancials = !!decision.financialProjection;
    const hasRisks = (decision.riskMatrix?.length ?? 0) > 0;
    const hasAssumptions = (decision.assumptions?.length ?? 0) > 0;
    const hasMitigation = !!decision.mitigationPlan;

    const dataCompleteness =
      [hasFinancials, hasRisks, hasAssumptions, hasMitigation].filter(Boolean)
        .length / 4;

    const raw = 0.3 + dataCompleteness * 0.5;
    return {
      raw,
      calibrated: raw * 0.95,
      effective: raw * 0.9,
      factors: [],
    };
  }

  const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0);
  const raw =
    factors.reduce((sum, f) => sum + f.value * f.weight, 0) / totalWeight;

  // Calibration: apply slight downward adjustment for overconfidence
  const calibrated = raw * 0.97;

  // Effective: penalize for unvalidated critical assumptions
  const unvalidatedCritical = (decision.assumptions ?? []).filter(
    (a) => !a.validated && a.impact === "CRITICAL"
  ).length;
  const effectivePenalty = Math.min(0.2, unvalidatedCritical * 0.08);
  const effective = Math.max(0.1, calibrated - effectivePenalty);

  return {
    raw,
    calibrated,
    effective,
    factors,
  };
}

// ─── Monte Carlo Engine ──────────────────────────────────────
export function runMonteCarlo(
  decision: Partial<DecisionRecord>,
  simulations: number = 10000
): MonteCarloResult {
  const projection = decision.financialProjection;
  if (!projection) {
    return {
      simulations,
      p05: 0,
      p25: 0,
      p50: 0,
      p75: 0,
      p95: 0,
      mean: 0,
      stdDev: 0,
      probabilityOfSuccess: 0,
      riskAdjustedValue: 0,
    };
  }

  const { p05 = 0, p50 = 0, p95 = 0 } = projection;

  // Estimate mean and std dev from percentiles
  const mean = p50;
  const stdDev = (p95 - p05) / (2 * 1.645); // Approximate from 90% CI

  // Run simulations using Box-Muller transform
  const results: number[] = [];
  for (let i = 0; i < simulations; i++) {
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const value = mean + stdDev * z;
    results.push(value);
  }

  results.sort((a, b) => a - b);

  const getPercentile = (p: number) =>
    results[Math.floor((p / 100) * simulations)];

  const successCount = results.filter((v) => v > 0).length;
  const probabilityOfSuccess = successCount / simulations;

  const riskScore = (decision.riskScore ?? 50) / 100;
  const riskAdjustedValue = mean * (1 - riskScore * 0.3);

  return {
    simulations,
    p05: getPercentile(5),
    p25: getPercentile(25),
    p50: getPercentile(50),
    p75: getPercentile(75),
    p95: getPercentile(95),
    mean,
    stdDev,
    probabilityOfSuccess,
    riskAdjustedValue,
  };
}

// ─── Sensitivity Analysis ────────────────────────────────────
export function runSensitivityAnalysis(
  decision: Partial<DecisionRecord>
): SensitivityResult[] {
  const results: SensitivityResult[] = [];
  const baseScore = decision.decisionScore ?? 50;

  // Sensitivity to impact level
  const impactValues: Record<ImpactLevel, number> = {
    LOW: 25,
    MEDIUM: 50,
    HIGH: 75,
    CRITICAL: 100,
  };
  const currentImpact = impactValues[decision.impactLevel ?? "MEDIUM"];
  results.push({
    variable: "Impact Level",
    baseValue: currentImpact,
    lowValue: currentImpact * 0.7,
    highValue: Math.min(100, currentImpact * 1.3),
    impact: 0.35,
    elasticity: 0.35,
  });

  // Sensitivity to risk score
  const currentRisk = decision.riskScore ?? 50;
  results.push({
    variable: "Risk Score",
    baseValue: currentRisk,
    lowValue: currentRisk * 0.6,
    highValue: Math.min(100, currentRisk * 1.4),
    impact: -0.28,
    elasticity: -0.28,
  });

  // Sensitivity to confidence
  const currentConfidence = (decision.confidence?.effective ?? 0.5) * 100;
  results.push({
    variable: "Confidence",
    baseValue: currentConfidence,
    lowValue: currentConfidence * 0.7,
    highValue: Math.min(100, currentConfidence * 1.3),
    impact: 0.22,
    elasticity: 0.22,
  });

  // Sensitivity to financial projection
  if (decision.financialProjection?.p50) {
    const p50 = decision.financialProjection.p50;
    results.push({
      variable: "Expected Value (P50)",
      baseValue: p50,
      lowValue: p50 * 0.5,
      highValue: p50 * 1.5,
      impact: 0.18,
      elasticity: 0.18,
    });
  }

  return results.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
}

// ─── Score Label ─────────────────────────────────────────────
export function getScoreLabel(score: number): {
  label: string;
  color: string;
  bg: string;
} {
  if (score >= 75)
    return { label: "Strong", color: "text-emerald-400", bg: "bg-emerald-400/10" };
  if (score >= 55)
    return { label: "Moderate", color: "text-amber-400", bg: "bg-amber-400/10" };
  if (score >= 35)
    return { label: "Weak", color: "text-orange-400", bg: "bg-orange-400/10" };
  return { label: "Critical", color: "text-red-400", bg: "bg-red-400/10" };
}

export function getRiskLabel(score: number): {
  label: string;
  color: string;
  bg: string;
} {
  if (score >= 75)
    return { label: "Critical", color: "text-red-400", bg: "bg-red-400/10" };
  if (score >= 55)
    return { label: "High", color: "text-orange-400", bg: "bg-orange-400/10" };
  if (score >= 35)
    return { label: "Medium", color: "text-amber-400", bg: "bg-amber-400/10" };
  return { label: "Low", color: "text-emerald-400", bg: "bg-emerald-400/10" };
}

export function getReadinessStatus(
  decisionScore: number,
  riskScore: number,
  confidence: number
): "GREEN" | "YELLOW" | "RED" {
  if (decisionScore >= 65 && riskScore <= 50 && confidence >= 0.65)
    return "GREEN";
  if (decisionScore >= 40 && riskScore <= 75 && confidence >= 0.4)
    return "YELLOW";
  return "RED";
}
