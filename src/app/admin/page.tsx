"use client";

import { Settings, Users, Shield, Zap, Database } from "lucide-react";
import { DEMO_TENANT } from "@/lib/auth/tenant-context";
import { getPlanFeatures } from "@/lib/auth/tenant-context";
import { cn } from "@/lib/utils";

export default function AdminPage() {
  const ctx = DEMO_TENANT;
  const features = getPlanFeatures(ctx.planTier);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Workspace settings and entitlements
        </p>
      </div>

      {/* Workspace Info */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">Workspace</h2>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Tenant ID</span>
              <span className="text-white font-mono text-xs">{ctx.tenantId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Workspace ID</span>
              <span className="text-white font-mono text-xs">{ctx.workspaceId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Plan Tier</span>
              <span
                className={cn(
                  "text-xs font-bold px-2 py-0.5 rounded-full",
                  ctx.planTier === "ENTERPRISE"
                    ? "bg-violet-400/10 text-violet-400"
                    : ctx.planTier === "PRO"
                    ? "bg-blue-400/10 text-blue-400"
                    : "bg-slate-600 text-slate-300"
                )}
              >
                {ctx.planTier}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Current User</h2>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">User ID</span>
              <span className="text-white font-mono text-xs">{ctx.userId}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Roles</span>
              <div className="flex gap-1">
                {ctx.roles.map((role) => (
                  <span
                    key={role}
                    className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Entitlements */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Entitlements & Quotas</h2>
        </div>
        <div className="space-y-3">
          {ctx.entitlements.map((ent) => {
            const used = ent.used ?? 0;
            const limit = ent.limit ?? 999;
            const pct = (used / limit) * 100;

            return (
              <div key={ent.feature}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">
                    {ent.feature.replace(/_/g, " ")}
                  </span>
                  <span className="text-slate-400">
                    {used}/{limit}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      pct >= 90
                        ? "bg-red-400"
                        : pct >= 70
                        ? "bg-amber-400"
                        : "bg-blue-400"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plan Features */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-white">
            {ctx.planTier} Plan Features
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-2 text-sm">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
              <span className="text-slate-300">{feature}</span>
            </div>
          ))}
        </div>
      </div>

      {/* RBAC Info */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-4 h-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-white">RBAC Configuration</h2>
        </div>
        <div className="space-y-2">
          {[
            { role: "OWNER", permissions: ["All permissions"] },
            { role: "EXEC", permissions: ["Create, Approve, Archive decisions", "Run Board Mode", "Export"] },
            { role: "MANAGER", permissions: ["Create decisions", "Run Board Mode", "Export"] },
            { role: "VIEWER", permissions: ["Read-only access"] },
          ].map(({ role, permissions }) => (
            <div
              key={role}
              className="flex items-start gap-3 p-3 bg-slate-900/50 rounded-lg border border-slate-700/30"
            >
              <span className="text-xs font-bold px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded flex-shrink-0">
                {role}
              </span>
              <div className="text-xs text-slate-400">
                {permissions.join(" · ")}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
