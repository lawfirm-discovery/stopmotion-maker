"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

export function PayPalResultClient() {
  const sp = useSearchParams();
  const status = sp.get("status");
  const token = sp.get("token"); // PayPal orderId
  const [msg, setMsg] = useState<string>("처리 중...");

  useEffect(() => {
    async function run() {
      if (status !== "success") {
        setMsg("결제가 취소되었습니다.");
        return;
      }
      if (!token) {
        setMsg("orderId(token)가 없습니다.");
        return;
      }
      const res = await fetch("/api/billing/paypal/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: token }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(`결제 확정 실패: ${j?.error ?? "UNKNOWN"}`);
        return;
      }
      setMsg(`충전 완료. 현재 크레딧: ${j?.balance ?? "?"}`);
    }
    run();
  }, [status, token]);

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="rounded-2xl border bg-white p-6">
        <div className="text-lg font-semibold">PayPal 결제 결과</div>
        <div className="mt-2 text-sm text-zinc-700">{msg}</div>
        <a className="mt-6 inline-block rounded-xl border bg-white px-4 py-2 text-sm" href="/">
          홈으로
        </a>
      </div>
    </main>
  );
}





