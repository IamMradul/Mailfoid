"use client";

import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  confidence: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function ConfidenceBar({
  confidence,
  size = "md",
  showLabel = true,
  className,
}: ConfidenceBarProps) {
  const pct = Math.round(confidence * 100);

  const color =
    pct >= 75
      ? "from-emerald-500 to-emerald-400"
      : pct >= 50
      ? "from-amber-500 to-yellow-400"
      : pct >= 25
      ? "from-orange-500 to-orange-400"
      : "from-red-500 to-red-400";

  const bgGlow =
    pct >= 75
      ? "shadow-emerald-500/20"
      : pct >= 50
      ? "shadow-amber-500/20"
      : pct >= 25
      ? "shadow-orange-500/20"
      : "shadow-red-500/20";

  const heights = { sm: "h-1.5", md: "h-2", lg: "h-3" };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "flex-1 overflow-hidden rounded-full bg-zinc-800/50",
          heights[size]
        )}
      >
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-all duration-700 shadow-sm",
            color,
            bgGlow
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span
          className={cn(
            "font-mono text-xs font-semibold tabular-nums",
            pct >= 75
              ? "text-emerald-400"
              : pct >= 50
              ? "text-amber-400"
              : pct >= 25
              ? "text-orange-400"
              : "text-red-400"
          )}
        >
          {pct}%
        </span>
      )}
    </div>
  );
}

export function ConfidenceBadge({
  confidence,
  className,
}: {
  confidence: number;
  className?: string;
}) {
  const pct = Math.round(confidence * 100);

  const label =
    pct >= 80
      ? "High confidence"
      : pct >= 50
      ? "Medium confidence"
      : pct >= 25
      ? "Low confidence"
      : "Very low confidence";

  const styles =
    pct >= 80
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
      : pct >= 50
      ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
      : pct >= 25
      ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
      : "bg-red-500/10 text-red-400 border-red-500/20";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        styles,
        className
      )}
    >
      <span className="font-mono">{pct}%</span>
      <span className="text-[10px] opacity-70">·</span>
      <span>{label}</span>
    </span>
  );
}
