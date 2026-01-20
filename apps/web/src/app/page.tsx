/* eslint-disable @next/next/no-img-element */

"use client";

import { useMemo, useState } from "react";
import { signIn, signOut, useSession } from "next-auth/react";

import { InteractiveHoverButton } from "@/components/InteractiveHoverButton";

export default function Home() {
  const { data: session, status } = useSession();

  const [prompt, setPrompt] = useState(
    "A cute lemon character waving. White background. Minimal motion between frames.",
  );
  const [frames, setFrames] = useState(12);
  const [useAi, setUseAi] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => prompt.trim().length > 0 && !loading, [prompt, loading]);

  async function onGenerate() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, frames, useAi }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j?.error ?? "GENERATION_FAILED");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "stopmotion-sheets.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "UNKNOWN_ERROR");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-16">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-white">
              <span className="text-xl">SM</span>
            </div>
            <div>
              <div className="text-lg font-semibold leading-6">Stopmotion Maker</div>
              <div className="text-sm text-zinc-600">Prompt → printable frames (PDF)</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {status === "authenticated" ? (
              <>
                <span className="text-sm text-zinc-600">
                  {session.user?.email ?? "Signed in"}
                </span>
                <button
                  onClick={() => signOut()}
                  className="rounded-xl border bg-white px-3 py-2 text-sm"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <button
                onClick={() => signIn("google")}
                className="rounded-xl border bg-white px-3 py-2 text-sm"
              >
                Google 로그인
              </button>
            )}
          </div>
        </header>

        <section className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4">
            <label className="text-sm font-medium text-zinc-800">Prompt</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              className="w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-zinc-300"
              placeholder="Describe the stopmotion scene..."
            />

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm">
                <span className="text-zinc-700">Frames</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={frames}
                  onChange={(e) => setFrames(Number(e.target.value || 12))}
                  className="w-20 rounded-lg border px-2 py-1 text-sm"
                />
              </label>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={useAi}
                  onChange={(e) => setUseAi(e.target.checked)}
                />
                <span className="text-zinc-700">Use AI images (OpenAI)</span>
              </label>
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            ) : null}

            <div className="flex items-center justify-end">
              <InteractiveHoverButton
                disabled={!canSubmit}
                onClick={onGenerate}
                className="disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Generating..." : "Generate PDF"}
              </InteractiveHoverButton>
            </div>
          </div>
        </section>

        <section className="text-sm text-zinc-600">
          <div className="font-medium text-zinc-800">Tip</div>
          <p className="mt-1">
            “Keep the character consistent, slight motion only” 같은 문장을 넣으면 프레임 간
            연결감이 좋아집니다.
          </p>
        </section>
      </main>
    </div>
  );
}
