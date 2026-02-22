"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Search, Filter, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { cn, formatDate } from "@/lib/utils";
import type { DecisionRecord, DecisionStatus, ImpactLevel } from "@/lib/types/domain";

const STATUS_LABELS: Record<DecisionStatus, { label: string; color: string }> = {
  DRAFT: { label: "Draft", color: "text-slate-400" },
  STRUCTURED: { label: "Structured", color: "text-blue-400" },
  RISK_ASSESSED: { label: "Risk Assessed", color: "text-amber-400" },
  SCORED: { label: "Scored", color: "text-violet-400" },
  BOARD_DELIBERATED: { label: "Board Deliberated", color: "text-cyan-400" },
  APPROVED: { label: "Approved", color: "text-emerald-400" },
  ARCHIVED: { label: "Archived", color: "text-slate-500" },
};

const IMPACT_VARIANTS: Record<ImpactLevel, "danger" | "warning" | "info" | "neutral"> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

export default function DecisionsPage() {
  const [decisions, setDecisions] = useState<DecisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<DecisionStatus | "ALL">("ALL");

  const fetchDecisions = useCallback(async () => {
    try {
      const res = await fetch("/api/decisions/list");
      const data = await res.json();
      setDecisions(data.decisions ?? []);
    } catch (err) {
      console.error("Failed to fetch decisions", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDecisions();
  }, [fetchDecisions]);

  const filtered = decisions.filter((d) => {
    const matchesSearch =
      search === "" ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.objective.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Decision Portfolio</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {decisions.length} strategic decisions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDecisions}
            className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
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

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search decisions..."
            className="w-full pl-9 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DecisionStatus | "ALL")}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Status</option>
            {Object.entries(STATUS_LABELS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-slate-400 mb-4">No decisions found</p>
          <Link
            href="/decisions/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create your first decision
          </Link>
        </div>
      ) : (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">
                  Decision
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">
                  Impact
                </th>
                <th className="text-center px-4 py-3 text-xs font-medium text-slate-400">
                  Score
                </th>
                <th className="text-center px-4 py-3 text-xs font-medium text-slate-400">
                  Risk
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400">
                  Updated
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((decision) => {
                const statusCfg = STATUS_LABELS[decision.status];
                return (
                  <tr
                    key={decision.decisionId}
                    className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/decisions/${decision.decisionId}`}
                        className="group"
                      >
                        <div className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors">
                          {decision.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {decision.objective}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-medium", statusCfg.color)}>
                        {statusCfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={IMPACT_VARIANTS[decision.impactLevel]} size="sm">
                        {decision.impactLevel}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ScoreRing score={decision.decisionScore} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div
                        className={cn(
                          "text-sm font-semibold",
                          decision.riskScore >= 70
                            ? "text-red-400"
                            : decision.riskScore >= 40
                            ? "text-amber-400"
                            : "text-emerald-400"
                        )}
                      >
                        {Math.round(decision.riskScore)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-400">
                        {formatDate(decision.updatedAt)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
