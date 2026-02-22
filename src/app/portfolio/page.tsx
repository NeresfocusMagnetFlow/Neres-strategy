"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { BarChart3, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { ScoreRing } from "@/components/ui/score-ring";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DecisionRecord, ImpactLevel } from "@/lib/types/domain";

const IMPACT_VARIANTS: Record<ImpactLevel, "danger" | "warning" | "info" | "neutral"> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

function formatValue(v: number): string {
  if (Math.abs(v) >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `$${(v / 1000).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

export default function PortfolioPage() {
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/decisions/list");
      const data = await res.json();
      setDecisions(data.decisions ?? []);
    } catch (err) {
      console.error("Failed to fetch portfolio data", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const withFinancials = decisions.filter((d) => d.financialProjection?.p50);
  const totalExpectedValue = withFinancials.reduce(
    (sum, d) => sum + (d.financialProjection?.p50 ?? 0),
    0
  );
  const totalP05 = withFinancials.reduce(
    (sum, d) => sum + (d.financialProjection?.p05 ?? 0),
    0
  );
  const totalP95 = withFinancials.reduce(
    (sum, d) => sum + (d.financialProjection?.p95 ?? 0),
    0
  );

  const avgScore =
    decisions.length > 0
      ? decisions.reduce((sum, d) => sum + d.decisionScore, 0) / decisions.length
      : 0;

  const avgRisk =
    decisions.length > 0
      ? decisions.reduce((sum, d) => sum + d.riskScore, 0) / decisions.length
      : 0;

  // Sort by score descending for portfolio view
  const sorted = [...decisions].sort((a, b) => b.decisionScore - a.decisionScore);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Portfolio Overview</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Value vs risk across all strategic decisions
        </p>
      </div>

      {/* Portfolio Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            <span className="text-xs text-slate-400">Total Expected Value</span>
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            {formatValue(totalExpectedValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            P05: {formatValue(totalP05)} · P95: {formatValue(totalP95)}
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-violet-400" />
            <span className="text-xs text-slate-400">Avg Decision Score</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {Math.round(avgScore)}/100
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {decisions.filter((d) => d.decisionScore >= 65).length} strong decisions
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-slate-400">Avg Risk Score</span>
          </div>
          <div
            className={cn(
              "text-2xl font-bold",
              avgRisk >= 70 ? "text-red-400" : avgRisk >= 40 ? "text-amber-400" : "text-emerald-400"
            )}
          >
            {Math.round(avgRisk)}/100
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {decisions.filter((d) => d.riskScore >= 70).length} high-risk decisions
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-slate-400">Portfolio Size</span>
          </div>
          <div className="text-2xl font-bold text-white">{decisions.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            {decisions.filter((d) => d.status === "APPROVED").length} approved
          </div>
        </div>
      </div>

      {/* Value vs Risk Matrix (Visual) */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-white mb-4">
          Score vs Risk Matrix
        </h2>
        <div className="relative h-64 bg-slate-900/50 rounded-lg border border-slate-700/30 overflow-hidden">
          {/* Quadrant labels */}
          <div className="absolute top-2 left-2 text-[10px] text-emerald-400/50 font-medium">
            HIGH SCORE / LOW RISK ✓
          </div>
          <div className="absolute top-2 right-2 text-[10px] text-amber-400/50 font-medium">
            HIGH SCORE / HIGH RISK ⚠
          </div>
          <div className="absolute bottom-2 left-2 text-[10px] text-slate-500 font-medium">
            LOW SCORE / LOW RISK
          </div>
          <div className="absolute bottom-2 right-2 text-[10px] text-red-400/50 font-medium">
            LOW SCORE / HIGH RISK ✗
          </div>

          {/* Grid lines */}
          <div className="absolute inset-0 flex items-center">
            <div className="w-full h-px bg-slate-700/50" />
          </div>
          <div className="absolute inset-0 flex justify-center">
            <div className="h-full w-px bg-slate-700/50" />
          </div>

          {/* Decision dots */}
          {decisions.map((d) => {
            const x = (d.riskScore / 100) * 90 + 5; // 5–95%
            const y = 100 - ((d.decisionScore / 100) * 90 + 5); // Inverted: high score = top

            const color =
              d.decisionScore >= 65 && d.riskScore <= 50
                ? "bg-emerald-400"
                : d.decisionScore >= 65 && d.riskScore > 50
                ? "bg-amber-400"
                : d.riskScore > 70
                ? "bg-red-400"
                : "bg-slate-400";

            return (
              <Link
                key={d.decisionId}
                href={`/decisions/${d.decisionId}`}
                className="absolute group"
                style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
                title={d.title}
              >
                <div
                  className={cn(
                    "w-3 h-3 rounded-full transition-all group-hover:scale-150",
                    color
                  )}
                />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10">
                  <div className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-[10px] text-white whitespace-nowrap">
                    {d.title.slice(0, 30)}
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Axis labels */}
          <div className="absolute bottom-0 left-0 right-0 flex justify-between px-4 pb-1">
            <span className="text-[9px] text-slate-600">Low Risk →</span>
            <span className="text-[9px] text-slate-600">→ High Risk</span>
          </div>
        </div>
        <div className="flex items-center gap-4 mt-3 text-[10px] text-slate-500">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            Strong (Score≥65, Risk≤50)
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            Caution (Score≥65, Risk&gt;50)
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-red-400" />
            High Risk
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-slate-400" />
            Other
          </div>
        </div>
      </div>

      {/* Decision Table */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-700/50">
          <h2 className="text-sm font-semibold text-white">
            Portfolio Rankings (by Decision Score)
          </h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700/30">
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">#</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Decision</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">Impact</th>
              <th className="text-center px-4 py-3 text-xs font-medium text-slate-400">Score</th>
              <th className="text-center px-4 py-3 text-xs font-medium text-slate-400">Risk</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-slate-400">Expected Value</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d, i) => (
              <tr
                key={d.decisionId}
                className="border-b border-slate-700/20 hover:bg-slate-700/20 transition-colors"
              >
                <td className="px-4 py-3 text-xs text-slate-500">{i + 1}</td>
                <td className="px-4 py-3">
                  <Link
                    href={`/decisions/${d.decisionId}`}
                    className="text-sm font-medium text-white hover:text-blue-300 transition-colors"
                  >
                    {d.title}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={IMPACT_VARIANTS[d.impactLevel]} size="sm">
                    {d.impactLevel}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-center">
                  <ScoreRing score={d.decisionScore} size="sm" />
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      d.riskScore >= 70
                        ? "text-red-400"
                        : d.riskScore >= 40
                        ? "text-amber-400"
                        : "text-emerald-400"
                    )}
                  >
                    {Math.round(d.riskScore)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {d.financialProjection?.p50 ? (
                    <span className="text-sm font-medium text-emerald-400">
                      {formatValue(d.financialProjection.p50)}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
