"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  TrendingUp,
  Shield,
  Brain,
  Plus,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Activity,
} from "lucide-react";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import type { WarRoomSnapshot, DecisionCard, DecisionStatus, ImpactLevel } from "@/lib/types/domain";

// ─── Status Config ───────────────────────────────────────────
const STATUS_CONFIG: Record<
  DecisionStatus,
  { label: string; color: string; bg: string; icon: React.ElementType }
> = {
  DRAFT: { label: "Draft", color: "text-slate-400", bg: "bg-slate-700", icon: Clock },
  STRUCTURED: { label: "Structured", color: "text-blue-400", bg: "bg-blue-400/10", icon: Activity },
  RISK_ASSESSED: { label: "Risk Assessed", color: "text-amber-400", bg: "bg-amber-400/10", icon: AlertTriangle },
  SCORED: { label: "Scored", color: "text-violet-400", bg: "bg-violet-400/10", icon: TrendingUp },
  BOARD_DELIBERATED: { label: "Board Deliberated", color: "text-cyan-400", bg: "bg-cyan-400/10", icon: Brain },
  APPROVED: { label: "Approved", color: "text-emerald-400", bg: "bg-emerald-400/10", icon: CheckCircle2 },
  ARCHIVED: { label: "Archived", color: "text-slate-500", bg: "bg-slate-700", icon: XCircle },
};

const IMPACT_CONFIG: Record<ImpactLevel, { label: string; variant: "danger" | "warning" | "info" | "neutral" }> = {
  LOW: { label: "Low", variant: "neutral" },
  MEDIUM: { label: "Medium", variant: "info" },
  HIGH: { label: "High", variant: "warning" },
  CRITICAL: { label: "Critical", variant: "danger" },
};

// ─── Decision Card Component ─────────────────────────────────
function DecisionCardItem({ card }: { card: DecisionCard }) {
  const statusCfg = STATUS_CONFIG[card.status];
  const impactCfg = IMPACT_CONFIG[card.impactLevel];
  const StatusIcon = statusCfg.icon;

  const readinessColor =
    card.readiness === "GREEN"
      ? "border-emerald-500/30 bg-emerald-500/5"
      : card.readiness === "YELLOW"
      ? "border-amber-500/30 bg-amber-500/5"
      : "border-red-500/30 bg-red-500/5";

  const readinessDot =
    card.readiness === "GREEN"
      ? "bg-emerald-400"
      : card.readiness === "YELLOW"
      ? "bg-amber-400"
      : "bg-red-400";

  return (
    <Link href={`/decisions/${card.decisionId}`}>
      <div
        className={cn(
          "group p-4 rounded-xl border transition-all hover:scale-[1.01] cursor-pointer",
          readinessColor
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <div className={cn("w-2 h-2 rounded-full flex-shrink-0", readinessDot)} />
              <span className="text-xs text-slate-500">{formatDate(card.updatedAt)}</span>
            </div>
            <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2 group-hover:text-blue-300 transition-colors">
              {card.title}
            </h3>
          </div>
          <ScoreRing score={card.decisionScore} size="sm" label="Score" />
        </div>

        {/* Metrics Row */}
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1">
            <div className="text-[10px] text-slate-500 mb-1">Risk</div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  card.riskScore >= 70
                    ? "bg-red-400"
                    : card.riskScore >= 40
                    ? "bg-amber-400"
                    : "bg-emerald-400"
                )}
                style={{ width: `${card.riskScore}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">{Math.round(card.riskScore)}/100</div>
          </div>
          <div className="flex-1">
            <div className="text-[10px] text-slate-500 mb-1">Confidence</div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-400 rounded-full transition-all"
                style={{ width: `${card.confidence * 100}%` }}
              />
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {Math.round(card.confidence * 100)}%
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge variant={impactCfg.variant} size="sm">
              {impactCfg.label}
            </Badge>
            <div
              className={cn(
                "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border",
                statusCfg.color,
                statusCfg.bg,
                "border-current/20"
              )}
            >
              <StatusIcon className="w-2.5 h-2.5" />
              {statusCfg.label}
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-blue-400 transition-colors" />
        </div>
      </div>
    </Link>
  );
}

// ─── Stat Card ───────────────────────────────────────────────
function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
  trend?: "up" | "down" | "stable";
}) {
  return (
    <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <div className={cn("p-2 rounded-lg", color)}>
          <Icon className="w-4 h-4" />
        </div>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium",
              trend === "up" ? "text-emerald-400" : trend === "down" ? "text-red-400" : "text-slate-400"
            )}
          >
            {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-white mb-0.5">{value}</div>
      <div className="text-xs font-medium text-slate-300">{title}</div>
      {subtitle && <div className="text-[10px] text-slate-500 mt-0.5">{subtitle}</div>}
    </div>
  );
}

// ─── War Room Dashboard ──────────────────────────────────────
export function WarRoom() {
  const [snapshot, setSnapshot] = useState<WarRoomSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/decisions/list");
      const data = await res.json();
      setSnapshot(data.snapshot);
    } catch (err) {
      console.error("Failed to fetch war room data", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3 text-slate-400">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span className="text-sm">Loading War Room...</span>
        </div>
      </div>
    );
  }

  if (!snapshot) return null;

  const { activeDecisions, portfolioSnapshot, agentHealth, confidenceSummary, topRisks } = snapshot;

  const readinessColor =
    snapshot.decisionReadiness === "GREEN"
      ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
      : snapshot.decisionReadiness === "YELLOW"
      ? "text-amber-400 bg-amber-400/10 border-amber-400/20"
      : "text-red-400 bg-red-400/10 border-red-400/20";

  const formatValue = (v: number) => {
    if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
    if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`;
    return `$${v.toFixed(0)}`;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">War Room</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Strategic decision governance · {formatDateTime(snapshot.generatedAt)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium", readinessColor)}>
            <div className={cn("w-2 h-2 rounded-full animate-pulse",
              snapshot.decisionReadiness === "GREEN" ? "bg-emerald-400" :
              snapshot.decisionReadiness === "YELLOW" ? "bg-amber-400" : "bg-red-400"
            )} />
            {snapshot.decisionReadiness} — Decision Readiness
          </div>
          <button
            onClick={handleRefresh}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
          </button>
          <Link
            href="/decisions/new"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Decision
          </Link>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard
          title="Active Decisions"
          value={portfolioSnapshot.totalDecisions}
          subtitle={`${activeDecisions.filter(d => d.status === "APPROVED").length} approved`}
          icon={Briefcase}
          color="bg-blue-500/10 text-blue-400"
          trend="up"
        />
        <StatCard
          title="Avg Decision Score"
          value={`${Math.round(portfolioSnapshot.avgScore)}/100`}
          subtitle="Portfolio quality"
          icon={TrendingUp}
          color="bg-violet-500/10 text-violet-400"
          trend={portfolioSnapshot.avgScore >= 60 ? "up" : "down"}
        />
        <StatCard
          title="Portfolio Value"
          value={formatValue(portfolioSnapshot.totalExpectedValue ?? 0)}
          subtitle="Expected P50"
          icon={BarChart}
          color="bg-emerald-500/10 text-emerald-400"
          trend="up"
        />
        <StatCard
          title="Avg Risk Score"
          value={`${Math.round(portfolioSnapshot.avgRisk)}/100`}
          subtitle={`${topRisks.length} critical risks`}
          icon={Shield}
          color={portfolioSnapshot.avgRisk >= 60 ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-400"}
          trend={portfolioSnapshot.avgRisk >= 60 ? "down" : "stable"}
        />
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-3 gap-6">
        {/* Decision Cards — 2/3 width */}
        <div className="col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Decision Portfolio</h2>
            <Link href="/decisions" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {activeDecisions.slice(0, 6).map((card) => (
              <DecisionCardItem key={card.decisionId} card={card} />
            ))}
          </div>
        </div>

        {/* Right Panel — 1/3 width */}
        <div className="space-y-4">
          {/* Agent Health */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Brain className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-semibold text-white">Agent Health</h3>
              <div
                className={cn(
                  "ml-auto w-2 h-2 rounded-full",
                  agentHealth.status === "GREEN"
                    ? "bg-emerald-400"
                    : agentHealth.status === "YELLOW"
                    ? "bg-amber-400"
                    : "bg-red-400"
                )}
              />
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Board Runs Today</span>
                  <span className="text-white font-medium">
                    {agentHealth.boardRunsToday}/{agentHealth.boardRunsLimit}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-violet-400 rounded-full"
                    style={{
                      width: `${(agentHealth.boardRunsToday / agentHealth.boardRunsLimit) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Avg Confidence</span>
                  <span className="text-white font-medium">
                    {Math.round(agentHealth.avgConfidence * 100)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      agentHealth.avgConfidence >= 0.65
                        ? "bg-emerald-400"
                        : agentHealth.avgConfidence >= 0.4
                        ? "bg-amber-400"
                        : "bg-red-400"
                    )}
                    style={{ width: `${agentHealth.avgConfidence * 100}%` }}
                  />
                </div>
              </div>
              {agentHealth.lastRunAt && (
                <div className="text-[10px] text-slate-500">
                  Last run: {formatDateTime(agentHealth.lastRunAt)}
                </div>
              )}
            </div>
          </div>

          {/* Top Risks */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <h3 className="text-sm font-semibold text-white">Top Risks</h3>
            </div>
            {topRisks.length === 0 ? (
              <p className="text-xs text-slate-500">No critical risks identified</p>
            ) : (
              <div className="space-y-2">
                {topRisks.slice(0, 4).map((risk) => (
                  <div key={risk.riskId} className="flex items-start gap-2">
                    <div
                      className={cn(
                        "w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0",
                        risk.riskLevel === "CRITICAL" ? "bg-red-400" : "bg-amber-400"
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-300 leading-snug line-clamp-2">
                        {risk.description}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-500">
                          P: {Math.round(risk.probability * 100)}%
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            risk.riskLevel === "CRITICAL" ? "text-red-400" : "text-amber-400"
                          )}
                        >
                          {risk.riskLevel}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Confidence Summary */}
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-semibold text-white">Confidence</h3>
            </div>
            <div className="flex items-center gap-4">
              <ScoreRing
                score={confidenceSummary.overall * 100}
                size="md"
                label="Overall"
              />
              <div className="space-y-2">
                <div>
                  <div className="text-xs text-slate-400">Trend</div>
                  <div
                    className={cn(
                      "text-sm font-medium",
                      confidenceSummary.trend === "UP"
                        ? "text-emerald-400"
                        : confidenceSummary.trend === "DOWN"
                        ? "text-red-400"
                        : "text-slate-300"
                    )}
                  >
                    {confidenceSummary.trend === "UP"
                      ? "↑ Improving"
                      : confidenceSummary.trend === "DOWN"
                      ? "↓ Declining"
                      : "→ Stable"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Low Confidence</div>
                  <div className="text-sm font-medium text-white">
                    {confidenceSummary.lowConfidenceDecisions} decisions
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Placeholder icon
function Briefcase({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
    </svg>
  );
}

function BarChart({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}
