"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Shield,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
  Loader2,
  Archive,
  Play,
  Check,
} from "lucide-react";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";
import { cn, formatDateTime, formatDate } from "@/lib/utils";
import { getScoreLabel, getRiskLabel } from "@/lib/engines/decision-score";
import { getPolicySummary } from "@/lib/engines/policy-compiler";
import type {
  DecisionRecord,
  PolicyCompileResult,
  AuditEvent,
  ImpactLevel,
  RiskLevel,
} from "@/lib/types/domain";

// ─── Section Card ────────────────────────────────────────────
function SectionCard({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
  badge,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-slate-700/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-semibold text-white">{title}</span>
          {badge}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500" />
        )}
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}

// ─── Risk Matrix ─────────────────────────────────────────────
function RiskMatrix({ risks }: { risks: DecisionRecord["riskMatrix"] }) {
  if (risks.length === 0) {
    return (
      <p className="text-sm text-slate-500 italic">No risks assessed yet.</p>
    );
  }

  const riskColors: Record<RiskLevel, string> = {
    LOW: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    MEDIUM: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    HIGH: "text-orange-400 bg-orange-400/10 border-orange-400/20",
    CRITICAL: "text-red-400 bg-red-400/10 border-red-400/20",
  };

  return (
    <div className="space-y-3">
      {risks.map((risk) => (
        <div
          key={risk.riskId}
          className="p-3 bg-slate-900/50 rounded-lg border border-slate-700/50"
        >
          <div className="flex items-start justify-between gap-3 mb-2">
            <p className="text-sm text-slate-200 flex-1">{risk.description}</p>
            <span
              className={cn(
                "text-xs font-medium px-2 py-0.5 rounded-full border flex-shrink-0",
                riskColors[risk.riskLevel]
              )}
            >
              {risk.riskLevel}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span>Probability: {Math.round(risk.probability * 100)}%</span>
            <span>Impact: {risk.impact}</span>
            {risk.residualRisk !== undefined && (
              <span>Residual: {risk.residualRisk}/100</span>
            )}
          </div>
          {risk.mitigationStrategy && (
            <p className="text-xs text-slate-400 mt-2 border-t border-slate-700/50 pt-2">
              <span className="text-slate-500">Mitigation: </span>
              {risk.mitigationStrategy}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Initiatives List ────────────────────────────────────────
function InitiativesList({
  initiatives,
}: {
  initiatives: DecisionRecord["initiatives"];
}) {
  if (initiatives.length === 0) {
    return (
      <p className="text-sm text-slate-500 italic">No initiatives defined yet.</p>
    );
  }

  const statusColors = {
    PENDING: "text-slate-400",
    IN_PROGRESS: "text-blue-400",
    DONE: "text-emerald-400",
    BLOCKED: "text-red-400",
  };

  const priorityColors = {
    LOW: "text-slate-400",
    MEDIUM: "text-amber-400",
    HIGH: "text-orange-400",
  };

  return (
    <div className="space-y-2">
      {initiatives.map((init) => (
        <div
          key={init.initiativeId}
          className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700/50"
        >
          <div
            className={cn(
              "w-2 h-2 rounded-full mt-1.5 flex-shrink-0",
              init.status === "DONE"
                ? "bg-emerald-400"
                : init.status === "IN_PROGRESS"
                ? "bg-blue-400"
                : init.status === "BLOCKED"
                ? "bg-red-400"
                : "bg-slate-500"
            )}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-sm font-medium text-white">{init.title}</span>
              <span className={cn("text-xs", statusColors[init.status])}>
                {init.status.replace("_", " ")}
              </span>
            </div>
            <p className="text-xs text-slate-400">{init.description}</p>
            <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-500">
              <span className={priorityColors[init.priority]}>
                {init.priority} priority
              </span>
              {init.owner && <span>Owner: {init.owner}</span>}
              {init.dueDate && <span>Due: {formatDate(init.dueDate)}</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Policy Gate ─────────────────────────────────────────────
function PolicyGate({ policyResult }: { policyResult: PolicyCompileResult }) {
  const summary = getPolicySummary(policyResult);

  const statusColors = {
    GREEN: "border-emerald-500/30 bg-emerald-500/5",
    YELLOW: "border-amber-500/30 bg-amber-500/5",
    RED: "border-red-500/30 bg-red-500/5",
  };

  const labelColors = {
    GREEN: "text-emerald-400",
    YELLOW: "text-amber-400",
    RED: "text-red-400",
  };

  return (
    <div className={cn("p-4 rounded-xl border", statusColors[summary.status])}>
      <div className="flex items-center gap-2 mb-2">
        <Shield className={cn("w-4 h-4", labelColors[summary.status])} />
        <span className={cn("text-sm font-semibold", labelColors[summary.status])}>
          {summary.label}
        </span>
        <span className="text-xs text-slate-400">— {summary.description}</span>
      </div>

      {policyResult.violations.length > 0 && (
        <div className="space-y-1.5 mt-3">
          {policyResult.violations.map((v) => (
            <div key={v.ruleId} className="flex items-start gap-2">
              <AlertTriangle
                className={cn(
                  "w-3.5 h-3.5 mt-0.5 flex-shrink-0",
                  v.severity === "BLOCK" ? "text-red-400" : "text-amber-400"
                )}
              />
              <div>
                <span className="text-xs font-medium text-slate-200">
                  {v.ruleName}
                </span>
                <p className="text-xs text-slate-400">{v.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {policyResult.warnings.length > 0 && (
        <div className="space-y-1.5 mt-3">
          {policyResult.warnings.map((w) => (
            <div key={w.ruleId} className="flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-400" />
              <div>
                <span className="text-xs font-medium text-slate-200">
                  {w.ruleName}
                </span>
                <p className="text-xs text-slate-400">{w.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Audit Trail ─────────────────────────────────────────────
function AuditTrail({ events }: { events: AuditEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-slate-500 italic">No audit events yet.</p>;
  }

  const actionLabels: Record<string, string> = {
    DECISION_CREATED: "Decision created",
    DECISION_STRUCTURED: "Decision structured",
    RISK_ASSESSED: "Risk assessed",
    DECISION_SCORED: "Decision scored",
    BOARD_DELIBERATION_REQUESTED: "Board deliberation requested",
    BOARD_DELIBERATION_COMPLETED: "Board deliberation completed",
    DECISION_APPROVED: "Decision approved",
    DECISION_ARCHIVED: "Decision archived",
    SCORE_OVERRIDDEN: "Score overridden",
    POLICY_BLOCKED: "Approval blocked by policy",
    DOCUMENT_EXPORTED: "Document exported",
  };

  return (
    <div className="space-y-2">
      {events.map((event) => (
        <div key={event.eventId} className="flex items-start gap-3">
          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 mt-1.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-300">
                {actionLabels[event.action] ?? event.action}
              </span>
              <span className="text-[10px] text-slate-500">
                {formatDateTime(event.timestamp)}
              </span>
            </div>
            <div className="text-[10px] text-slate-600">
              User: {event.userId} · Request: {event.requestId.slice(0, 8)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Decision Workspace ──────────────────────────────────────
export function DecisionWorkspace({ decisionId }: { decisionId: string }) {
  const router = useRouter();
  const [decision, setDecision] = useState<DecisionRecord | null>(null);
  const [policyResult, setPolicyResult] = useState<PolicyCompileResult | null>(null);
  const [auditTrail, setAuditTrail] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchDecision = useCallback(async () => {
    try {
      const res = await fetch(`/api/decisions/${decisionId}`);
      const data = await res.json();
      if (data.decision) {
        setDecision(data.decision);
        setPolicyResult(data.policyResult);
        setAuditTrail(data.auditTrail ?? []);
      }
    } catch (err) {
      console.error("Failed to fetch decision", err);
    } finally {
      setLoading(false);
    }
  }, [decisionId]);

  useEffect(() => {
    fetchDecision();
  }, [fetchDecision]);

  const runAction = async (action: string, endpoint: string) => {
    setActionLoading(action);
    setMessage(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decisionId }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.error ?? "Action failed",
        });
        return;
      }

      if (data.decision) {
        setDecision(data.decision);
        if (data.policyResult) setPolicyResult(data.policyResult);
      }

      setMessage({ type: "success", text: `${action} completed successfully` });
      await fetchDecision();
    } catch {
      setMessage({ type: "error", text: "Network error" });
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!decision) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-400">Decision not found</p>
      </div>
    );
  }

  const scoreLabel = getScoreLabel(decision.decisionScore);
  const riskLabel = getRiskLabel(decision.riskScore);

  const impactColors: Record<ImpactLevel, string> = {
    LOW: "text-slate-400",
    MEDIUM: "text-blue-400",
    HIGH: "text-amber-400",
    CRITICAL: "text-red-400",
  };

  const canScore = ["DRAFT", "STRUCTURED", "RISK_ASSESSED"].includes(decision.status);
  const canBoard = ["SCORED", "RISK_ASSESSED", "STRUCTURED"].includes(decision.status);
  const canApprove = ["SCORED", "BOARD_DELIBERATED"].includes(decision.status);
  const canArchive = decision.status !== "ARCHIVED";

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors mt-0.5"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <Badge
              variant={
                decision.impactLevel === "CRITICAL"
                  ? "danger"
                  : decision.impactLevel === "HIGH"
                  ? "warning"
                  : "info"
              }
            >
              {decision.impactLevel}
            </Badge>
            <span className="text-xs text-slate-500">
              {decision.status.replace(/_/g, " ")}
            </span>
            {decision.reversibility && (
              <span className="text-xs text-slate-500">
                · {decision.reversibility.replace(/_/g, " ")}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-white">{decision.title}</h1>
          <p className="text-sm text-slate-400 mt-1">{decision.objective}</p>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div
          className={cn(
            "flex items-center gap-2 p-3 rounded-lg text-sm",
            message.type === "success"
              ? "bg-emerald-400/10 border border-emerald-400/20 text-emerald-400"
              : "bg-red-400/10 border border-red-400/20 text-red-400"
          )}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertTriangle className="w-4 h-4" />
          )}
          {message.text}
        </div>
      )}

      {/* Score Overview */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex items-center gap-4">
          <ScoreRing score={decision.decisionScore} size="md" label="Score" />
          <div>
            <div className={cn("text-sm font-semibold", scoreLabel.color)}>
              {scoreLabel.label}
            </div>
            <div className="text-xs text-slate-400">Decision Score</div>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex items-center gap-4">
          <ScoreRing
            score={decision.riskScore}
            size="md"
            label="Risk"
            colorClass={
              decision.riskScore >= 70
                ? "stroke-red-400"
                : decision.riskScore >= 40
                ? "stroke-amber-400"
                : "stroke-emerald-400"
            }
          />
          <div>
            <div className={cn("text-sm font-semibold", riskLabel.color)}>
              {riskLabel.label}
            </div>
            <div className="text-xs text-slate-400">Risk Score</div>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 flex items-center gap-4">
          <ScoreRing
            score={decision.confidence.effective * 100}
            size="md"
            label="Conf."
            colorClass="stroke-blue-400"
          />
          <div>
            <div className="text-sm font-semibold text-blue-400">
              {Math.round(decision.confidence.effective * 100)}%
            </div>
            <div className="text-xs text-slate-400">Confidence</div>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-2">Financial (P50)</div>
          {decision.financialProjection ? (
            <>
              <div className="text-lg font-bold text-emerald-400">
                {formatValue(decision.financialProjection.p50 ?? 0)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                P05: {formatValue(decision.financialProjection.p05 ?? 0)} ·
                P95: {formatValue(decision.financialProjection.p95 ?? 0)}
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-500 italic">Not projected</div>
          )}
        </div>
      </div>

      {/* Policy Gate */}
      {policyResult && <PolicyGate policyResult={policyResult} />}

      {/* Action Buttons */}
      <div className="flex items-center gap-3 flex-wrap">
        {canScore && (
          <ActionButton
            label="Calculate Score"
            icon={TrendingUp}
            loading={actionLoading === "score"}
            onClick={() => runAction("score", "/api/decisions/score")}
            variant="primary"
          />
        )}
        {canBoard && (
          <ActionButton
            label="Run Board Mode"
            icon={Brain}
            loading={actionLoading === "board"}
            onClick={() => runAction("board", "/api/decisions/board-deliberate")}
            variant="violet"
          />
        )}
        {canApprove && policyResult?.canApprove && (
          <ActionButton
            label="Approve Decision"
            icon={Check}
            loading={actionLoading === "approve"}
            onClick={() => runAction("approve", "/api/decisions/approve")}
            variant="success"
          />
        )}
        {canArchive && (
          <ActionButton
            label="Archive"
            icon={Archive}
            loading={actionLoading === "archive"}
            onClick={() => {}}
            variant="ghost"
          />
        )}
      </div>

      {/* Content Sections */}
      <div className="space-y-4">
        <SectionCard
          title="Risk Matrix"
          icon={Shield}
          badge={
            <span className="ml-2 text-xs text-slate-500">
              {decision.riskMatrix.length} risks
            </span>
          }
        >
          <RiskMatrix risks={decision.riskMatrix} />
        </SectionCard>

        <SectionCard
          title="Initiatives & Action Plan"
          icon={Play}
          badge={
            <span className="ml-2 text-xs text-slate-500">
              {decision.initiatives.length} initiatives
            </span>
          }
        >
          <InitiativesList initiatives={decision.initiatives} />
        </SectionCard>

        {decision.boardSummary && (
          <SectionCard title="Board Deliberation" icon={Brain}>
            <BoardSummaryView summary={decision.boardSummary} />
          </SectionCard>
        )}

        <SectionCard
          title="Assumptions"
          icon={FileText}
          defaultOpen={false}
          badge={
            <span className="ml-2 text-xs text-slate-500">
              {decision.assumptions.length} assumptions
            </span>
          }
        >
          {decision.assumptions.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No assumptions defined.</p>
          ) : (
            <div className="space-y-2">
              {decision.assumptions.map((a) => (
                <div
                  key={a.assumptionId}
                  className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700/50"
                >
                  <div
                    className={cn(
                      "w-2 h-2 rounded-full mt-1.5 flex-shrink-0",
                      a.validated ? "bg-emerald-400" : "bg-amber-400"
                    )}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-slate-200">{a.description}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className={impactColors[a.impact]}>
                        {a.impact} impact
                      </span>
                      <span className={a.validated ? "text-emerald-400" : "text-amber-400"}>
                        {a.validated ? "✓ Validated" : "⚠ Unvalidated"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Audit Trail"
          icon={Clock}
          defaultOpen={false}
          badge={
            <span className="ml-2 text-xs text-slate-500">
              {auditTrail.length} events
            </span>
          }
        >
          <AuditTrail events={auditTrail} />
        </SectionCard>
      </div>
    </div>
  );
}

// ─── Board Summary View ──────────────────────────────────────
function BoardSummaryView({
  summary,
}: {
  summary: NonNullable<DecisionRecord["boardSummary"]>;
}) {
  const { AGENT_LABELS, STANCE_LABELS } = require("@/lib/engines/board-mode");

  const recColors = {
    APPROVE: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    REJECT: "text-red-400 bg-red-400/10 border-red-400/20",
    DEFER: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    ESCALATE: "text-violet-400 bg-violet-400/10 border-violet-400/20",
  };

  return (
    <div className="space-y-4">
      {/* Summary Header */}
      <div className="flex items-center gap-4 p-3 bg-slate-900/50 rounded-lg border border-slate-700/50">
        <div>
          <div className="text-xs text-slate-400 mb-1">Recommendation</div>
          <span
            className={cn(
              "text-sm font-bold px-3 py-1 rounded-full border",
              recColors[summary.recommendation]
            )}
          >
            {summary.recommendation}
          </span>
        </div>
        <div>
          <div className="text-xs text-slate-400 mb-1">Board Confidence</div>
          <div className="text-sm font-semibold text-white">
            {Math.round(summary.confidence * 100)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400 mb-1">Dissents</div>
          <div
            className={cn(
              "text-sm font-semibold",
              summary.dissents.length > 0 ? "text-amber-400" : "text-emerald-400"
            )}
          >
            {summary.dissents.length}
          </div>
        </div>
        <div className="flex-1">
          <div className="text-xs text-slate-400 mb-1">Executed</div>
          <div className="text-xs text-slate-300">
            {formatDateTime(summary.executedAt)}
          </div>
        </div>
      </div>

      {/* Synthesis */}
      <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-700/50">
        <div className="text-xs font-medium text-slate-400 mb-2">Board Synthesis</div>
        <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
          {summary.synthesis}
        </p>
      </div>

      {/* Memos */}
      <div className="space-y-2">
        {summary.memos.map((memo) => {
          const agentInfo = AGENT_LABELS[memo.agentRole];
          const stanceInfo = STANCE_LABELS[memo.stance];

          return (
            <div
              key={memo.memoId}
              className={cn(
                "p-3 rounded-lg border",
                stanceInfo.bg
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-base">{agentInfo.icon}</span>
                  <span className={cn("text-sm font-semibold", agentInfo.color)}>
                    {agentInfo.title}
                  </span>
                </div>
                <span
                  className={cn(
                    "text-xs font-medium px-2 py-0.5 rounded-full border",
                    stanceInfo.bg,
                    stanceInfo.color
                  )}
                >
                  {stanceInfo.label}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed mb-2">
                {memo.content}
              </p>
              {memo.concerns.length > 0 && (
                <div className="text-xs text-slate-400">
                  <span className="font-medium text-red-400">Concerns: </span>
                  {memo.concerns.join(" · ")}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Dissents */}
      {summary.dissents.length > 0 && (
        <div className="p-3 bg-red-400/5 border border-red-400/20 rounded-lg">
          <div className="text-xs font-medium text-red-400 mb-2">
            Formal Dissents ({summary.dissents.length})
          </div>
          {summary.dissents.map((d, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
              <span>
                <span className="font-medium">{d.agentRole}</span>: {d.reason}
                <span
                  className={cn(
                    "ml-2 font-medium",
                    d.severity === "CRITICAL"
                      ? "text-red-400"
                      : d.severity === "MAJOR"
                      ? "text-amber-400"
                      : "text-slate-400"
                  )}
                >
                  [{d.severity}]
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Action Button ───────────────────────────────────────────
function ActionButton({
  label,
  icon: Icon,
  loading,
  onClick,
  variant,
}: {
  label: string;
  icon: React.ElementType;
  loading: boolean;
  onClick: () => void;
  variant: "primary" | "violet" | "success" | "ghost";
}) {
  const variantStyles = {
    primary: "bg-blue-600 hover:bg-blue-500 text-white border-blue-500",
    violet: "bg-violet-600 hover:bg-violet-500 text-white border-violet-500",
    success: "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500",
    ghost: "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700",
  };

  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed",
        variantStyles[variant]
      )}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Icon className="w-4 h-4" />
      )}
      {label}
    </button>
  );
}

// ─── Helpers ─────────────────────────────────────────────────
function formatValue(v: number): string {
  if (Math.abs(v) >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `$${(v / 1000).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}
