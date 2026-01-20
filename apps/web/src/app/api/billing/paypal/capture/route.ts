import { authOptions } from "@/auth";
import { creditUser } from "@/lib/credits";
import { getPack } from "@/lib/billing/packs";
import { getServerSession } from "next-auth";
import { z } from "zod";

const schema = z.object({
  orderId: z.string().min(1).max(200),
});

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const mode = (process.env.PAYPAL_MODE ?? "sandbox").toLowerCase();
  if (!clientId || !clientSecret) throw new Error("PAYPAL_CLIENT_MISSING");
  const base =
    mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("PAYPAL_TOKEN_FAILED");
  const j = await res.json();
  return { base, token: j.access_token as string };
}

function parseCustomId(customId: string) {
  const parts = customId.split(";").map((p) => p.trim());
  const m = new Map<string, string>();
  for (const p of parts) {
    const [k, v] = p.split("=", 2);
    if (!k || !v) continue;
    m.set(k.trim(), v.trim());
  }
  return { uid: m.get("uid"), pack: m.get("pack") };
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.email;
  if (!userId) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { base, token } = await getPayPalAccessToken();
  const orderId = parsed.data.orderId;

  // capture
  const capRes = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: "{}",
  });
  const capJson = await capRes.json().catch(() => ({}));
  if (!capRes.ok) return Response.json({ error: "PAYPAL_CAPTURE_FAILED", capJson }, { status: 400 });

  if (String(capJson?.status ?? "").toUpperCase() !== "COMPLETED") {
    return Response.json({ error: "PAYPAL_NOT_COMPLETED", status: capJson?.status }, { status: 400 });
  }

  // read order details to get custom_id/pack
  const ordRes = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const ordJson = await ordRes.json().catch(() => ({}));
  const customId = ordJson?.purchase_units?.[0]?.custom_id;
  const { uid, pack: packId } = customId ? parseCustomId(String(customId)) : { uid: null, pack: null };
  if (!uid || uid !== userId || !packId) {
    return Response.json({ error: "PAYPAL_META_MISMATCH" }, { status: 400 });
  }

  const pack = getPack(packId);
  const amountValue = ordJson?.purchase_units?.[0]?.amount?.value;
  const amount = Number(amountValue ?? 0);
  if (amount !== pack.price) {
    return Response.json({ error: "AMOUNT_MISMATCH", expected: pack.price, actual: amount }, { status: 400 });
  }

  const credited = creditUser({
    userId,
    provider: "PAYPAL",
    providerPaymentId: orderId,
    amount: pack.credits,
    meta: { order: ordJson, capture: capJson },
  });

  return Response.json({ ...credited });
}


