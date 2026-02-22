"use client";
import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number; // 0–100
  size?: "sm" | "md" | "lg";
  label?: string;
  colorClass?: string;
  className?: string;
}

const sizeConfig = {
  sm: { size: 56, stroke: 4, fontSize: "text-sm", labelSize: "text-[9px]" },
  md: { size: 80, stroke: 5, fontSize: "text-lg", labelSize: "text-[10px]" },
  lg: { size: 112, stroke: 6, fontSize: "text-2xl", labelSize: "text-xs" },
};

export function ScoreRing({
  score,
  size = "md",
  label,
  colorClass,
  className,
}: ScoreRingProps) {
  const config = sizeConfig[size];
  const radius = (config.size - config.stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (colorClass) return colorClass;
    if (score >= 75) return "stroke-emerald-400";
    if (score >= 55) return "stroke-amber-400";
    if (score >= 35) return "stroke-orange-400";
    return "stroke-red-400";
  };

  const getTextColor = () => {
    if (colorClass) return colorClass.replace("stroke-", "text-");
    if (score >= 75) return "text-emerald-400";
    if (score >= 55) return "text-amber-400";
    if (score >= 35) return "text-orange-400";
    return "text-red-400";
  };

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: config.size, height: config.size }}
    >
      <svg
        width={config.size}
        height={config.size}
        className="-rotate-90"
      >
        {/* Background ring */}
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={config.stroke}
          className="text-slate-700"
        />
        {/* Score ring */}
        <circle
          cx={config.size / 2}
          cy={config.size / 2}
          r={radius}
          fill="none"
          strokeWidth={config.stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={cn("transition-all duration-700", getColor())}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("font-bold leading-none", config.fontSize, getTextColor())}>
          {Math.round(score)}
        </span>
        {label && (
          <span className={cn("text-slate-500 mt-0.5 leading-none", config.labelSize)}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
