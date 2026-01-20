import { authOptions } from "@/auth";
import { getPack } from "@/lib/billing/packs";
import { getServerSession } from "next-auth";
import { z } from "zod";

const schema = z.object({
  packId: z.string().min(1).max(50),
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

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.email;
  if (!userId) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const pack = getPack(parsed.data.packId);
  const { base, token } = await getPayPalAccessToken();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const returnUrl = `${appUrl}/payment/paypal/result?status=success`;
  const cancelUrl = `${appUrl}/payment/paypal/result?status=cancel`;

  const customId = `uid=${userId};pack=${pack.id}`;

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: customId,
          amount: { currency_code: pack.currency, value: String(pack.price) },
        },
      ],
      application_context: {
        return_url: returnUrl,
        cancel_url: cancelUrl,
        user_action: "PAY_NOW",
      },
    }),
  });
  if (!res.ok) return Response.json({ error: "PAYPAL_CREATE_ORDER_FAILED" }, { status: 400 });
  const j = await res.json();
  const approve = (j.links ?? []).find((l: any) => l?.rel === "approve")?.href;

  return Response.json({ orderId: j.id, approveUrl: approve });
}


