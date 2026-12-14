import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { recordCreditPurchase } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers.get("x-razorpay-signature") ?? "";
    const rawBody = await req.text();

    if (!webhookSecret) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET is not configured" },
        { status: 500 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const suppliedSignature = Buffer.from(signature, "hex");
    const expectedSignatureBytes = Buffer.from(expectedSignature, "hex");
    if (
      !/^[a-f0-9]{64}$/i.test(signature) ||
      suppliedSignature.length !== expectedSignatureBytes.length ||
      !crypto.timingSafeEqual(suppliedSignature, expectedSignatureBytes)
    ) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const payment = event.payload?.payment?.entity;
      const notes = payment?.notes ?? {};
      const userId = notes.user_id as string | undefined;
      const credits = Number(notes.credits ?? 0);
      const amountInr = Number(payment?.amount ?? 0) / 100;
      const packName = (notes.pack_name as string | undefined) || "Credit Top-Up";

      if (userId && credits > 0) {
        const result = await recordCreditPurchase({
          userId,
          credits,
          amountInr,
          packName,
          orderId: payment.order_id,
          paymentId: payment.id,
        });
        return NextResponse.json({ ok: true, result });
      }
    }

    return NextResponse.json({ ok: true, ignored: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing error" },
      { status: 500 }
    );
  }
}
