"use client";

import { cn } from "@/lib/utils";
import { Cloud, Cpu, Zap } from "lucide-react";

export type ImageProviderType = "openai" | "stable_diffusion" | "grok";

interface ProviderOption {
  id: ImageProviderType;
  name: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
}

const providers: ProviderOption[] = [
  {
    id: "openai",
    name: "OpenAI DALL-E",
    description: "클라우드 기반 고품질 이미지",
    icon: <Cloud className="w-5 h-5" />,
    badge: "클라우드",
  },
  {
    id: "stable_diffusion",
    name: "Stable Diffusion",
    description: "로컬 GPU - 빠른 생성",
    icon: <Cpu className="w-5 h-5" />,
    badge: "로컬",
  },
  {
    id: "grok",
    name: "Grok",
    description: "로컬 GPU - 창의적 스타일",
    icon: <Zap className="w-5 h-5" />,
    badge: "로컬",
  },
];

interface ProviderSelectorProps {
  value: ImageProviderType;
  onChange: (value: ImageProviderType) => void;
}

export function ProviderSelector({ value, onChange }: ProviderSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
        AI Provider 선택
      </label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {providers.map((provider) => (
          <button
            key={provider.id}
            type="button"
            onClick={() => onChange(provider.id)}
            className={cn(
              "flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all duration-200",
              value === provider.id
                ? "border-black dark:border-white bg-black/5 dark:bg-white/5"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700"
            )}
          >
            <div className="flex items-center justify-between w-full">
              <div
                className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center",
                  value === provider.id
                    ? "bg-black dark:bg-white text-white dark:text-black"
                    : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                )}
              >
                {provider.icon}
              </div>
              {provider.badge && (
                <span
                  className={cn(
                    "text-xs px-2 py-1 rounded-full",
                    provider.badge === "로컬"
                      ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
                      : "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                  )}
                >
                  {provider.badge}
                </span>
              )}
            </div>
            <div>
              <h4 className="font-medium">{provider.name}</h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                {provider.description}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
