"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import Link from "next/link";

import { HeroSection } from "@/components/landing/hero-section";
import { FeaturesBento } from "@/components/landing/features-bento";
import { NumberTicker } from "@/components/ui/number-ticker";

export default function Home() {
  const { data: session, status } = useSession();

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-lg border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black dark:bg-white text-white dark:text-black font-bold">
              SM
            </div>
            <span className="font-semibold hidden sm:block">Stopmotion Maker</span>
          </Link>

          <div className="flex items-center gap-4">
            {status === "authenticated" ? (
              <>
                <span className="text-sm text-zinc-600 dark:text-zinc-400 hidden sm:block">
                  {session.user?.email}
                </span>
                <button
                  onClick={() => signOut()}
                  className="px-4 py-2 text-sm rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="px-4 py-2 text-sm rounded-lg bg-black dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity"
              >
                로그인
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="pt-16">
        {/* Hero Section */}
        <HeroSection />

        {/* Stats Section */}
        <section className="py-16 px-6 bg-zinc-50 dark:bg-zinc-900/50">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold">
                  <NumberTicker value={3} />
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                  AI Providers
                </div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold">
                  <NumberTicker value={6} />
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                  스타일 옵션
                </div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold">
                  <NumberTicker value={24} />
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                  최대 프레임
                </div>
              </div>
              <div className="text-center">
                <div className="text-4xl md:text-5xl font-bold">
                  <NumberTicker value={2} />
                </div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
                  콘텐츠 타입
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <FeaturesBento />

        {/* CTA Section */}
        <section className="py-20 px-6 bg-black dark:bg-white text-white dark:text-black">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              지금 바로 시작하세요
            </h2>
            <p className="text-zinc-400 dark:text-zinc-600 mb-8 max-w-xl mx-auto">
              프롬프트 하나로 스톱모션 시트와 색칠공부 도안을 AI로 생성하세요.
            </p>
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white dark:bg-black text-black dark:text-white rounded-full font-medium hover:opacity-90 transition-opacity"
            >
              무료로 시작하기
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-bold text-sm">
              SM
            </div>
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              Stopmotion Maker
            </span>
          </div>
          <div className="text-sm text-zinc-500">
            AI-powered image generation for stopmotion and coloring books
          </div>
        </div>
      </footer>
    </div>
  );
}
