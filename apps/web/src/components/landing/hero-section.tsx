"use client";

import Link from "next/link";
import { Particles } from "@/components/ui/particles";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { ArrowRight, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative min-h-[80vh] flex flex-col items-center justify-center px-6 overflow-hidden">
      {/* Background particles */}
      <Particles
        className="absolute inset-0"
        quantity={50}
        color="#000000"
        staticity={30}
      />

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-8">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <Sparkles className="w-4 h-4 text-yellow-500" />
          <AnimatedShinyText className="text-sm">
            AI 기반 이미지 생성
          </AnimatedShinyText>
        </div>

        {/* Main heading */}
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-900 dark:from-white dark:via-zinc-300 dark:to-white bg-clip-text text-transparent">
            스톱모션 &amp; 색칠공부
          </span>
          <br />
          <span className="text-zinc-500 dark:text-zinc-400">
            AI 생성기
          </span>
        </h1>

        {/* Description */}
        <p className="text-lg md:text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
          AI가 만드는 스톱모션 프레임과 색칠공부 도안.
          <br className="hidden md:block" />
          OpenAI 또는 로컬 GPU로 빠르게 생성하세요.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link href="/create">
            <ShimmerButton
              className="px-8 py-4 text-lg font-medium"
              shimmerColor="#ffffff"
              background="rgba(0, 0, 0, 0.9)"
            >
              <span className="flex items-center gap-2">
                시작하기
                <ArrowRight className="w-5 h-5" />
              </span>
            </ShimmerButton>
          </Link>
        </div>
      </div>
    </section>
  );
}
