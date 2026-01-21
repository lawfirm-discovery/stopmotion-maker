"use client";

import { cn } from "@/lib/utils";

export type ImageStyle =
  | "realistic"
  | "artistic"
  | "cartoon"
  | "anime"
  | "sketch"
  | "watercolor";

export type ImageQuality = "standard" | "high" | "ultra";

export type ImageSize =
  | "1024x1024"
  | "1024x768"
  | "768x1024"
  | "1536x1024";

interface StyleSettingsProps {
  style: ImageStyle;
  quality: ImageQuality;
  size: ImageSize;
  onStyleChange: (style: ImageStyle) => void;
  onQualityChange: (quality: ImageQuality) => void;
  onSizeChange: (size: ImageSize) => void;
}

const styleOptions: { value: ImageStyle; label: string }[] = [
  { value: "realistic", label: "사실적" },
  { value: "artistic", label: "예술적" },
  { value: "cartoon", label: "카툰" },
  { value: "anime", label: "애니메" },
  { value: "sketch", label: "스케치" },
  { value: "watercolor", label: "수채화" },
];

const qualityOptions: { value: ImageQuality; label: string }[] = [
  { value: "standard", label: "표준" },
  { value: "high", label: "고품질" },
  { value: "ultra", label: "최고품질" },
];

const sizeOptions: { value: ImageSize; label: string }[] = [
  { value: "1024x1024", label: "정사각형 (1024x1024)" },
  { value: "1024x768", label: "가로 (1024x768)" },
  { value: "768x1024", label: "세로 (768x1024)" },
  { value: "1536x1024", label: "와이드 (1536x1024)" },
];

export function StyleSettings({
  style,
  quality,
  size,
  onStyleChange,
  onQualityChange,
  onSizeChange,
}: StyleSettingsProps) {
  return (
    <div className="space-y-6 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
      <h3 className="font-medium text-sm text-zinc-700 dark:text-zinc-300">
        로컬 GPU 설정
      </h3>

      {/* Style */}
      <div className="space-y-2">
        <label className="block text-sm text-zinc-600 dark:text-zinc-400">
          스타일
        </label>
        <div className="flex flex-wrap gap-2">
          {styleOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onStyleChange(option.value)}
              className={cn(
                "px-3 py-1.5 text-sm rounded-lg border transition-all",
                style === option.value
                  ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white"
                  : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quality */}
      <div className="space-y-2">
        <label className="block text-sm text-zinc-600 dark:text-zinc-400">
          품질
        </label>
        <div className="flex gap-2">
          {qualityOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onQualityChange(option.value)}
              className={cn(
                "flex-1 px-3 py-1.5 text-sm rounded-lg border transition-all",
                quality === option.value
                  ? "bg-black text-white border-black dark:bg-white dark:text-black dark:border-white"
                  : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-2">
        <label className="block text-sm text-zinc-600 dark:text-zinc-400">
          이미지 크기
        </label>
        <select
          value={size}
          onChange={(e) => onSizeChange(e.target.value as ImageSize)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        >
          {sizeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
