"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ImpactLevel, Reversibility } from "@/lib/types/domain";

const IMPACT_OPTIONS: { value: ImpactLevel; label: string; description: string; color: string }[] = [
  { value: "LOW", label: "Low", description: "Minimal business impact, easily reversible", color: "border-slate-600 hover:border-slate-500" },
  { value: "MEDIUM", label: "Medium", description: "Moderate impact on operations or revenue", color: "border-blue-500/50 hover:border-blue-400" },
  { value: "HIGH", label: "High", description: "Significant impact on strategy or financials", color: "border-amber-500/50 hover:border-amber-400" },
  { value: "CRITICAL", label: "Critical", description: "Company-defining decision with major consequences", color: "border-red-500/50 hover:border-red-400" },
];

const REVERSIBILITY_OPTIONS: { value: Reversibility; label: string; description: string }[] = [
  { value: "REVERSIBLE", label: "Reversible", description: "Can be undone with minimal cost" },
  { value: "PARTIALLY_REVERSIBLE", label: "Partially Reversible", description: "Can be partially undone with some cost" },
  { value: "IRREVERSIBLE", label: "Irreversible", description: "Cannot be undone once executed" },
];

interface FormData {
  title: string;
  objective: string;
  impactLevel: ImpactLevel;
  reversibility: Reversibility;
  financialProjection?: {
    expectedValue: number;
    currency: string;
    timeHorizonMonths: number;
    p05?: number;
    p50?: number;
    p95?: number;
  };
}

export function NewDecisionForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    title: "",
    objective: "",
    impactLevel: "MEDIUM",
    reversibility: "REVERSIBLE",
  });
  const [hasFinancials, setHasFinancials] = useState(false);
  const [financials, setFinancials] = useState({
    p50: "",
    p05: "",
    p95: "",
    timeHorizonMonths: "12",
  });

  const totalSteps = 3;

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      const payload = {
        ...form,
        financialProjection: hasFinancials
          ? {
              expectedValue: parseFloat(financials.p50) || 0,
              currency: "USD",
              timeHorizonMonths: parseInt(financials.timeHorizonMonths) || 12,
              p05: parseFloat(financials.p05) || undefined,
              p50: parseFloat(financials.p50) || undefined,
              p95: parseFloat(financials.p95) || undefined,
            }
          : undefined,
      };

      const res = await fetch("/api/decisions/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to create decision");
        return;
      }

      router.push(`/decisions/${data.decision.decisionId}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return form.title.length >= 5 && form.objective.length >= 20;
    if (step === 2) return !!form.impactLevel && !!form.reversibility;
    return true;
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => (step > 1 ? setStep(step - 1) : router.back())}
          className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">New Strategic Decision</h1>
          <p className="text-sm text-slate-400">
            Step {step} of {totalSteps}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="flex gap-2 mb-8">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-all",
              i < step ? "bg-blue-500" : "bg-slate-700"
            )}
          />
        ))}
      </div>

      {/* Step 1: Basic Info */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">
              What decision needs to be made?
            </h2>
            <p className="text-sm text-slate-400">
              Be specific and clear. This will be the foundation of your governance record.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Decision Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Expand to LATAM Market"
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Strategic Objective *
              </label>
              <textarea
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
                placeholder="Describe the objective, context, and expected outcome of this decision..."
                rows={4}
                className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
              />
              <div className="text-xs text-slate-500 mt-1">
                {form.objective.length}/20 minimum characters
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Impact & Reversibility */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">
              Assess the impact
            </h2>
            <p className="text-sm text-slate-400">
              This determines governance requirements and scoring weights.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Impact Level *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {IMPACT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setForm({ ...form, impactLevel: opt.value })}
                  className={cn(
                    "p-4 rounded-xl border text-left transition-all",
                    form.impactLevel === opt.value
                      ? cn(opt.color, "bg-slate-700/50")
                      : "border-slate-700 hover:border-slate-600 bg-slate-800/50"
                  )}
                >
                  <div className="text-sm font-semibold text-white mb-1">
                    {opt.label}
                  </div>
                  <div className="text-xs text-slate-400">{opt.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Reversibility *
            </label>
            <div className="space-y-2">
              {REVERSIBILITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setForm({ ...form, reversibility: opt.value })}
                  className={cn(
                    "w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3",
                    form.reversibility === opt.value
                      ? "border-blue-500/50 bg-blue-500/10"
                      : "border-slate-700 hover:border-slate-600 bg-slate-800/50"
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-full border-2 flex-shrink-0",
                      form.reversibility === opt.value
                        ? "border-blue-400 bg-blue-400"
                        : "border-slate-600"
                    )}
                  />
                  <div>
                    <div className="text-sm font-medium text-white">{opt.label}</div>
                    <div className="text-xs text-slate-400">{opt.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Financial Projection */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">
              Financial projection (optional)
            </h2>
            <p className="text-sm text-slate-400">
              Adding financial data enables Monte Carlo simulation and improves scoring accuracy.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setHasFinancials(!hasFinancials)}
              className={cn(
                "w-10 h-6 rounded-full transition-all relative",
                hasFinancials ? "bg-blue-500" : "bg-slate-700"
              )}
            >
              <div
                className={cn(
                  "w-4 h-4 bg-white rounded-full absolute top-1 transition-all",
                  hasFinancials ? "left-5" : "left-1"
                )}
              />
            </button>
            <span className="text-sm text-slate-300">Include financial projection</span>
          </div>

          {hasFinancials && (
            <div className="space-y-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    P05 (Pessimistic)
                  </label>
                  <input
                    type="number"
                    value={financials.p05}
                    onChange={(e) =>
                      setFinancials({ ...financials, p05: e.target.value })
                    }
                    placeholder="e.g., -500000"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    P50 (Base Case) *
                  </label>
                  <input
                    type="number"
                    value={financials.p50}
                    onChange={(e) =>
                      setFinancials({ ...financials, p50: e.target.value })
                    }
                    placeholder="e.g., 2000000"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    P95 (Optimistic)
                  </label>
                  <input
                    type="number"
                    value={financials.p95}
                    onChange={(e) =>
                      setFinancials({ ...financials, p95: e.target.value })
                    }
                    placeholder="e.g., 5000000"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Time Horizon (months)
                </label>
                <input
                  type="number"
                  value={financials.timeHorizonMonths}
                  onChange={(e) =>
                    setFinancials({
                      ...financials,
                      timeHorizonMonths: e.target.value,
                    })
                  }
                  placeholder="12"
                  className="w-32 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-sm placeholder-slate-600 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* Summary */}
          <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-2">
            <div className="text-xs font-medium text-slate-400 mb-3">Decision Summary</div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Title</span>
              <span className="text-white font-medium">{form.title}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Impact</span>
              <span className="text-white font-medium">{form.impactLevel}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Reversibility</span>
              <span className="text-white font-medium">
                {form.reversibility.replace(/_/g, " ")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-red-400/10 border border-red-400/20 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8">
        <button
          onClick={() => (step > 1 ? setStep(step - 1) : router.back())}
          className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          {step > 1 ? "Back" : "Cancel"}
        </button>

        {step < totalSteps ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-all",
              canProceed()
                ? "bg-blue-600 hover:bg-blue-500 text-white"
                : "bg-slate-700 text-slate-500 cursor-not-allowed"
            )}
          >
            Continue
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            Create Decision
          </button>
        )}
      </div>
    </div>
  );
}
