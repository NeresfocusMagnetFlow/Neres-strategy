// ============================================================
// Neres Boardroom™ — Tenant Context & Auth Infrastructure
// Multi-tenant isolation with RBAC
// ============================================================

import type { TenantContext, UserRole, PlanTier, Entitlement } from "@/lib/types/domain";
import { generateId } from "@/lib/utils";

// ─── Demo Tenant (MVP) ───────────────────────────────────────
// In production: resolve from JWT + DB lookup
export const DEMO_TENANT: TenantContext = {
  tenantId: "tenant-neres-demo",
  workspaceId: "ws-boardroom-main",
  userId: "user-ceo-001",
  roles: ["OWNER", "EXEC"],
  planTier: "ENTERPRISE",
  entitlements: [
    { feature: "board_mode", limit: 10, used: 3 },
    { feature: "proposals_per_day", limit: 5, used: 1 },
    { feature: "monte_carlo", limit: 20, used: 5 },
    { feature: "portfolio_optimizer", limit: 5, used: 1 },
  ],
  requestId: generateId(),
};

// ─── RBAC Permission Matrix ──────────────────────────────────
type Permission =
  | "decisions:create"
  | "decisions:approve"
  | "decisions:archive"
  | "board_mode:execute"
  | "board_mode:override"
  | "templates:edit"
  | "admin:entitlements"
  | "admin:limits"
  | "export:document";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  OWNER: [
    "decisions:create",
    "decisions:approve",
    "decisions:archive",
    "board_mode:execute",
    "board_mode:override",
    "templates:edit",
    "admin:entitlements",
    "admin:limits",
    "export:document",
  ],
  EXEC: [
    "decisions:create",
    "decisions:approve",
    "decisions:archive",
    "board_mode:execute",
    "export:document",
  ],
  MANAGER: [
    "decisions:create",
    "board_mode:execute",
    "export:document",
  ],
  VIEWER: [],
};

// ─── Permission Check ────────────────────────────────────────
export function hasPermission(
  ctx: TenantContext,
  permission: Permission
): boolean {
  return ctx.roles.some((role) =>
    ROLE_PERMISSIONS[role]?.includes(permission)
  );
}

export function requirePermission(
  ctx: TenantContext,
  permission: Permission
): void {
  if (!hasPermission(ctx, permission)) {
    throw new Error(
      `[RBAC] Permission denied: ${permission} for roles ${ctx.roles.join(", ")}`
    );
  }
}

// ─── Entitlement Check ───────────────────────────────────────
export function checkEntitlement(
  ctx: TenantContext,
  feature: string
): { allowed: boolean; remaining: number; limit: number } {
  const entitlement = ctx.entitlements.find((e) => e.feature === feature);

  if (!entitlement) {
    // Feature not in entitlements — check plan tier
    const planFeatures: Record<PlanTier, string[]> = {
      FREE: ["decisions:create", "decisions:score"],
      PRO: ["decisions:create", "decisions:score", "proposals", "optimizer"],
      ENTERPRISE: [
        "decisions:create",
        "decisions:score",
        "proposals",
        "optimizer",
        "board_mode",
        "monte_carlo",
        "portfolio_optimizer",
        "learning_weights",
      ],
    };

    const allowed = planFeatures[ctx.planTier]?.includes(feature) ?? false;
    return { allowed, remaining: allowed ? 999 : 0, limit: allowed ? 999 : 0 };
  }

  const limit = entitlement.limit ?? 999;
  const used = entitlement.used ?? 0;
  const remaining = Math.max(0, limit - used);

  return { allowed: remaining > 0, remaining, limit };
}

// ─── Plan Tier Features ──────────────────────────────────────
export function getPlanFeatures(tier: PlanTier): string[] {
  const features: Record<PlanTier, string[]> = {
    FREE: [
      "Create & structure decisions",
      "Basic decision scoring",
      "Risk matrix (up to 3 risks)",
      "5 decisions/month",
    ],
    PRO: [
      "Everything in FREE",
      "Unlimited decisions",
      "Advanced scoring",
      "Proposal generation",
      "Portfolio optimizer",
      "Export to PDF/Doc",
    ],
    ENTERPRISE: [
      "Everything in PRO",
      "Board Mode (AI deliberation)",
      "Monte Carlo simulation",
      "Portfolio optimizer",
      "Learning weight optimizer",
      "Custom policies",
      "Audit compliance reports",
      "Priority support",
    ],
  };
  return features[tier];
}

// ─── Request Context Factory ─────────────────────────────────
export function createRequestContext(
  base: Omit<TenantContext, "requestId">
): TenantContext {
  return {
    ...base,
    requestId: generateId(),
  };
}

// ─── User Display ────────────────────────────────────────────
export function getUserDisplayName(userId: string): string {
  // In production: lookup from user service
  const users: Record<string, string> = {
    "user-ceo-001": "Alex Neres",
    "user-exec-001": "Maria Santos",
    "user-mgr-001": "Carlos Lima",
  };
  return users[userId] ?? userId;
}

export function getRoleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    OWNER: "Owner",
    EXEC: "Executive",
    MANAGER: "Manager",
    VIEWER: "Viewer",
  };
  return labels[role];
}
