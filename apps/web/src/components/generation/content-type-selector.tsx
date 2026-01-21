"use client";

import { cn } from "@/lib/utils";
import { Film, Palette } from "lucide-react";

export type ContentType = "stopmotion" | "coloring";

interface ContentTypeSelectorProps {
  value: ContentType;
  onChange: (value: ContentType) => void;
}

export function ContentTypeSelector({
  value,
  onChange,
}: ContentTypeSelectorProps) {
  return (
    <div className="flex gap-4">
      <button
        type="button"
        onClick={() => onChange("stopmotion")}
        className={cn(
          "flex-1 flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200",
          value === "stopmotion"
            ? "border-black dark:border-white bg-black/5 dark:bg-white/5"
            : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
        )}
      >
        <div
          className={cn(
            "w-16 h-16 rounded-xl flex items-center justify-center transition-colors",
            value === "stopmotion"
              ? "bg-black dark:bg-white"
              : "bg-zinc-100 dark:bg-zinc-900"
          )}
        >
          <Film
            className={cn(
              "w-8 h-8 transition-colors",
              value === "stopmotion"
                ? "text-white dark:text-black"
                : "text-zinc-600 dark:text-zinc-400"
            )}
          />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-lg">스톱모션</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            연속 프레임 이미지 생성
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChange("coloring")}
        className={cn(
          "flex-1 flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all duration-200",
          value === "coloring"
            ? "border-black dark:border-white bg-black/5 dark:bg-white/5"
            : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
        )}
      >
        <div
          className={cn(
            "w-16 h-16 rounded-xl flex items-center justify-center transition-colors",
            value === "coloring"
              ? "bg-black dark:bg-white"
              : "bg-zinc-100 dark:bg-zinc-900"
          )}
        >
          <Palette
            className={cn(
              "w-8 h-8 transition-colors",
              value === "coloring"
                ? "text-white dark:text-black"
                : "text-zinc-600 dark:text-zinc-400"
            )}
          />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-lg">색칠공부</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            라인아트 도안 생성
          </p>
        </div>
      </button>
    </div>
  );
}
