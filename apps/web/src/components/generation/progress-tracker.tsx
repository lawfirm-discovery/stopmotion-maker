"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

interface ProgressTrackerProps {
  current: number;
  total: number;
  isGenerating: boolean;
}

export function ProgressTracker({
  current,
  total,
  isGenerating,
}: ProgressTrackerProps) {
  const progress = total > 0 ? (current / total) * 100 : 0;

  if (!isGenerating) return null;

  return (
    <div className="space-y-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm font-medium">이미지 생성 중...</span>
        </div>
        <span className="text-sm text-zinc-500">
          {current} / {total}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-black dark:bg-white transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Frame indicators */}
      <div className="flex gap-1">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "flex-1 h-1 rounded-full transition-colors duration-200",
              i < current
                ? "bg-green-500"
                : i === current
                ? "bg-black dark:bg-white animate-pulse"
                : "bg-zinc-200 dark:bg-zinc-700"
            )}
          />
        ))}
      </div>
    </div>
  );
}
