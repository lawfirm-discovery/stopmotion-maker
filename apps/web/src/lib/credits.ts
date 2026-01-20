import { getDb } from "@/lib/db";

export type CreditProvider = "PORTONE" | "PAYPAL";

export function getCreditBalance(userId: string) {
  const db = getDb();
  const row = db
    .prepare("select balance from credit_balance where user_id = ?")
    .get(userId) as { balance: number } | undefined;
  return row?.balance ?? 0;
}

export function creditUser(params: {
  userId: string;
  provider: CreditProvider;
  providerPaymentId: string;
  amount: number;
  meta?: unknown;
}) {
  const db = getDb();
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    // idempotency
    const existing = db
      .prepare(
        "select id, amount from credit_ledger where provider = ? and provider_payment_id = ?",
      )
      .get(params.provider, params.providerPaymentId) as
      | { id: number; amount: number }
      | undefined;

    if (existing) {
      return { ok: true as const, idempotent: true as const };
    }

    db.prepare(
      "insert into credit_ledger(user_id, provider, provider_payment_id, amount, meta_json, created_at) values (?, ?, ?, ?, ?, ?)",
    ).run(
      params.userId,
      params.provider,
      params.providerPaymentId,
      params.amount,
      params.meta ? JSON.stringify(params.meta) : null,
      now,
    );

    const current = getCreditBalance(params.userId);
    const next = current + params.amount;
    db.prepare(
      "insert into credit_balance(user_id, balance, updated_at) values (?, ?, ?) on conflict(user_id) do update set balance=excluded.balance, updated_at=excluded.updated_at",
    ).run(params.userId, next, now);

    return { ok: true as const, idempotent: false as const };
  });

  const result = tx();
  return { ...result, balance: getCreditBalance(params.userId) };
}





