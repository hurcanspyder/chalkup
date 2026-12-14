// Supabase Edge Function: Razorpay Webhook Verification & Wallet Top-Up
// Deploy with: supabase functions deploy razorpay-webhook

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function verifyRazorpaySignature(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const expectedHex = Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return expectedHex === signature;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  const webhookSecret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET") ?? "";
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const rawBody = await req.text();

  if (!webhookSecret || !(await verifyRazorpaySignature(rawBody, signature, webhookSecret))) {
    return new Response(JSON.stringify({ error: "Invalid signature" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const event = JSON.parse(rawBody);
  if (event.event === "payment.captured" || event.event === "order.paid") {
    const payment = event.payload?.payment?.entity;
    const notes = payment?.notes ?? {};
    const userId = notes.user_id;
    const credits = Math.round(Number(notes.credits ?? 0) * 10) / 10;
    const amountInr = Math.round((Number(payment?.amount ?? 0) / 100) * 10) / 10;
    const packName = notes.pack_name ?? "Credit Top-Up";

    if (userId && credits > 0) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
      );

      const { data, error } = await supabase.rpc("record_credit_purchase", {
        p_user_id: userId,
        p_credits: credits,
        p_amount_inr: amountInr,
        p_pack_name: packName,
        p_order_id: payment.order_id,
        p_payment_id: payment.id,
      });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true, data }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  return new Response(JSON.stringify({ ok: true, ignored: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
