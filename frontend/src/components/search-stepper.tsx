"use client";

import { cn } from "@/lib/utils";
import { Check, Loader2 } from "lucide-react";

export type StepStatus = "pending" | "active" | "completed" | "error";

interface Step {
  label: string;
  status: StepStatus;
}

interface SearchStepperProps {
  steps: Step[];
  className?: string;
}

export function SearchStepper({ steps, className }: SearchStepperProps) {
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between">
        {steps.map((step, i) => (
          <div key={step.label} className="flex flex-1 items-center">
            {/* Step indicator */}
            <div className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-500",
                  step.status === "completed" &&
                    "border-emerald-500 bg-emerald-500/20 text-emerald-400",
                  step.status === "active" &&
                    "border-cyan-500 bg-cyan-500/10 text-cyan-400 shadow-lg shadow-cyan-500/20 animate-pulse",
                  step.status === "pending" &&
                    "border-zinc-700 bg-zinc-800/50 text-zinc-600",
                  step.status === "error" &&
                    "border-red-500 bg-red-500/20 text-red-400"
                )}
              >
                {step.status === "completed" ? (
                  <Check className="h-4 w-4" />
                ) : step.status === "active" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={cn(
                  "text-[11px] font-medium whitespace-nowrap transition-colors",
                  step.status === "completed" && "text-emerald-400",
                  step.status === "active" && "text-cyan-400",
                  step.status === "pending" && "text-zinc-600",
                  step.status === "error" && "text-red-400"
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line */}
            {i < steps.length - 1 && (
              <div className="mx-2 mt-[-20px] h-0.5 flex-1">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-700",
                    step.status === "completed"
                      ? "bg-emerald-500/60"
                      : "bg-zinc-800"
                  )}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
