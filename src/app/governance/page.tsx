"use client";

import { useEffect, useState, useCallback } from "react";
import { Shield, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { GOVERNANCE_POLICIES } from "@/lib/engines/policy-compiler";
import { compileDecisionPolicies } from "@/lib/engines/policy-compiler";
import type { DecisionRecord, PolicyViolation } from "@/lib/types/domain";

interface PolicyStatus {
  decision: DecisionRecord;
  violations: PolicyViolation[];
  warnings: PolicyViolation[];
  canApprove: boolean;
}

export default function GovernancePage() {
  const [policyStatuses, setPolicyStatuses] = useState<PolicyStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/decisions/list");
      const data = await res.json();
      const decisions: DecisionRecord[] = data.decisions ?? [];

      const statuses = decisions.map((d) => {
        const result = compileDecisionPolicies(d);
        return {
          decision: d,
          violations: result.violations,
          warnings: result.warnings,
          canApprove: result.canApprove,
        };
      });

      setPolicyStatuses(statuses);
    } catch (err) {
      console.error("Failed to fetch governance data", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const blocked = policyStatuses.filter((s) => !s.canApprove);
  const warned = policyStatuses.filter(
    (s) => s.canApprove && s.warnings.length > 0
  );
  const compliant = policyStatuses.filter(
    (s) => s.canApprove && s.warnings.length === 0
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Governance</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Policy compliance across all strategic decisions
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-red-400/5 border border-red-400/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-sm font-semibold text-red-400">Blocked</span>
          </div>
          <div className="text-3xl font-bold text-white">{blocked.length}</div>
          <div className="text-xs text-slate-400 mt-1">
            Decisions with hard policy violations
          </div>
        </div>
        <div className="bg-amber-400/5 border border-amber-400/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-semibold text-amber-400">Caution</span>
          </div>
          <div className="text-3xl font-bold text-white">{warned.length}</div>
          <div className="text-xs text-slate-400 mt-1">
            Decisions with warnings
          </div>
        </div>
        <div className="bg-emerald-400/5 border border-emerald-400/20 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-semibold text-emerald-400">Compliant</span>
          </div>
          <div className="text-3xl font-bold text-white">{compliant.length}</div>
          <div className="text-xs text-slate-400 mt-1">
            Decisions passing all policies
          </div>
        </div>
      </div>

      {/* Policy Rules Reference */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-blue-400" />
          <h2 className="text-sm font-semibold text-white">
            Active Governance Policies ({GOVERNANCE_POLICIES.length})
          </h2>
        </div>
        <div className="space-y-2">
          {GOVERNANCE_POLICIES.map((policy) => (
            <div
              key={policy.ruleId}
              className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700/30"
            >
              <span
                className={cn(
                  "text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0 mt-0.5",
                  policy.severity === "BLOCK"
                    ? "bg-red-400/10 text-red-400"
                    : policy.severity === "SOFT_BLOCK"
                    ? "bg-orange-400/10 text-orange-400"
                    : policy.severity === "WARN"
                    ? "bg-amber-400/10 text-amber-400"
                    : "bg-blue-400/10 text-blue-400"
                )}
              >
                {policy.severity}
              </span>
              <div>
                <div className="text-sm font-medium text-white">
                  {policy.name}
                </div>
                <div className="text-xs text-slate-400">{policy.description}</div>
              </div>
              <span className="ml-auto text-xs text-slate-600 flex-shrink-0">
                {policy.ruleId}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Decision Compliance Status */}
      {!loading && policyStatuses.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-700/50">
            <h2 className="text-sm font-semibold text-white">
              Decision Compliance Status
            </h2>
          </div>
          <div className="divide-y divide-slate-700/30">
            {policyStatuses.map(({ decision, violations, warnings, canApprove }) => (
              <div key={decision.decisionId} className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div
                        className={cn(
                          "w-2 h-2 rounded-full",
                          !canApprove
                            ? "bg-red-400"
                            : warnings.length > 0
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                        )}
                      />
                      <span className="text-sm font-medium text-white">
                        {decision.title}
                      </span>
                    </div>
                    {violations.length > 0 && (
                      <div className="ml-4 space-y-1">
                        {violations.map((v) => (
                          <div
                            key={v.ruleId}
                            className="flex items-center gap-2 text-xs"
                          >
                            <AlertTriangle
                              className={cn(
                                "w-3 h-3",
                                v.severity === "BLOCK"
                                  ? "text-red-400"
                                  : "text-orange-400"
                              )}
                            />
                            <span className="text-slate-300">{v.ruleName}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {warnings.length > 0 && (
                      <div className="ml-4 space-y-1">
                        {warnings.map((w) => (
                          <div
                            key={w.ruleId}
                            className="flex items-center gap-2 text-xs"
                          >
                            <Info className="w-3 h-3 text-amber-400" />
                            <span className="text-slate-400">{w.ruleName}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium px-2 py-1 rounded-full border flex-shrink-0",
                      !canApprove
                        ? "text-red-400 bg-red-400/10 border-red-400/20"
                        : warnings.length > 0
                        ? "text-amber-400 bg-amber-400/10 border-amber-400/20"
                        : "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
                    )}
                  >
                    {!canApprove ? "BLOCKED" : warnings.length > 0 ? "CAUTION" : "COMPLIANT"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
