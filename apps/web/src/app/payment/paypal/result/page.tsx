import { Suspense } from "react";

import { PayPalResultClient } from "./result-client";

export default function PayPalResultPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-xl px-6 py-16">
          <div className="rounded-2xl border bg-white p-6">
            <div className="text-lg font-semibold">PayPal 결제 결과</div>
            <div className="mt-2 text-sm text-zinc-700">처리 중...</div>
          </div>
        </main>
      }
    >
      <PayPalResultClient />
    </Suspense>
  );
}


