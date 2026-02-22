"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  Shield,
  BarChart3,
  Settings,
  Zap,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    href: "/",
    label: "War Room",
    icon: LayoutDashboard,
    description: "Executive overview",
  },
  {
    href: "/decisions",
    label: "Decisions",
    icon: Briefcase,
    description: "Decision portfolio",
  },
  {
    href: "/governance",
    label: "Governance",
    icon: Shield,
    description: "Policies & compliance",
  },
  {
    href: "/portfolio",
    label: "Portfolio",
    icon: BarChart3,
    description: "Value vs risk",
  },
  {
    href: "/admin",
    label: "Admin",
    icon: Settings,
    description: "Workspace settings",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-violet-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-none">
              Neres Boardroom™
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              AI Governance Engine
            </div>
          </div>
        </div>
      </div>

      {/* Workspace */}
      <div className="px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-800/50">
          <div className="w-6 h-6 rounded bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-[10px] font-bold text-white">
            N
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-white truncate">
              Neres Corp
            </div>
            <div className="text-[10px] text-slate-500">Enterprise Plan</div>
          </div>
          <ChevronRight className="w-3 h-3 text-slate-600" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all group",
                isActive
                  ? "bg-blue-600/20 text-blue-400 border border-blue-500/20"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <Icon
                className={cn(
                  "w-4 h-4 flex-shrink-0",
                  isActive ? "text-blue-400" : "text-slate-500 group-hover:text-slate-300"
                )}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium leading-none">{item.label}</div>
                <div
                  className={cn(
                    "text-[10px] mt-0.5",
                    isActive ? "text-blue-400/70" : "text-slate-600"
                  )}
                >
                  {item.description}
                </div>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
            AN
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium text-white">Alex Neres</div>
            <div className="text-[10px] text-slate-500">CEO · Owner</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
