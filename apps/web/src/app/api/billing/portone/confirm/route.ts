import { authOptions } from "@/auth";
import { getPack } from "@/lib/billing/packs";
import { creditUser } from "@/lib/credits";
import { getServerSession } from "next-auth";
import { z } from "zod";

const schema = z.object({
  paymentId: z.string().min(1).max(200),
  packId: z.string().min(1).max(50),
});

async function fetchPortOnePayment(paymentId: string) {
  const secret = process.env.PORTONE_API_SECRET;
  if (!secret) throw new Error("PORTONE_API_SECRET_MISSING");

  const res = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
    headers: {
      Authorization: `PortOne ${secret}`,
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("PORTONE_FETCH_FAILED");
  return await res.json();
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.email; // MVP: email을 user id로 사용 (운영에서는 provider sub 권장)
  if (!userId) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { paymentId, packId } = parsed.data;
  const pack = getPack(packId);

  const payment = await fetchPortOnePayment(paymentId);

  const status = String(payment?.status ?? "");
  const amountPaid = Number(payment?.amount?.paid ?? payment?.amount?.total ?? 0);

  if (!["PAID", "COMPLETED"].includes(status.toUpperCase())) {
    return Response.json({ error: "PAYMENT_NOT_PAID", status }, { status: 400 });
  }
  if (amountPaid !== pack.price) {
    return Response.json(
      { error: "AMOUNT_MISMATCH", expected: pack.price, actual: amountPaid },
      { status: 400 },
    );
  }

  const credited = creditUser({
    userId,
    provider: "PORTONE",
    providerPaymentId: paymentId,
    amount: pack.credits,
    meta: { packId, payment },
  });

  return Response.json({ ...credited });
}


