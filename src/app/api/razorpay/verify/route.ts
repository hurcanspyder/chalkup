import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getActiveUser, getBackendMode, recordCreditPurchase } from "@/lib/db";
import { ExternalTimeoutError, withTimeout } from "@/lib/timeout";
import {
  calculateCustomCredits,
  CREDIT_PACKS,
  MIN_CUSTOM_TOPUP_INR,
  roundToOneDecimal,
} from "@/lib/pricing";

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.account_status === "suspended") {
      return NextResponse.json({ error: "This account is currently suspended." }, { status: 403 });
    }
    if (user.role !== "tutor") {
      return NextResponse.json(
        { error: "Only tutor accounts can purchase credits." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const orderId = String(body.razorpay_order_id ?? "").trim();
    const paymentId = String(body.razorpay_payment_id ?? "").trim();
    const signature = String(body.razorpay_signature ?? "").trim();
    const packId = body.packId as string | undefined;
    const customAmountInr = body.customAmountInr ? Number(body.customAmountInr) : undefined;
    const simulated = Boolean(body.simulated);

    let amountInr = 0;
    let credits = 0;
    let packName = "";

    if (packId && packId !== "custom") {
      const pack = CREDIT_PACKS.find((p) => p.id === packId);
      if (!pack) {
        return NextResponse.json({ error: "Invalid credit pack" }, { status: 400 });
      }
      amountInr = pack.amountInr;
      credits = pack.totalCredits;
      packName = pack.name;
    } else if (typeof customAmountInr === "number" && customAmountInr >= MIN_CUSTOM_TOPUP_INR) {
      amountInr = roundToOneDecimal(customAmountInr);
      credits = calculateCustomCredits(amountInr);
      packName = `Custom Top-Up (₹${amountInr})`;
    } else {
      return NextResponse.json({ error: "Invalid top-up amount" }, { status: 400 });
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (Boolean(keyId) !== Boolean(keySecret)) {
      return NextResponse.json(
        { error: "Razorpay is only partially configured. Set both API keys." },
        { status: 503 }
      );
    }

    if (keyId && keySecret) {
      if (simulated || !orderId || !paymentId || !signature) {
        return NextResponse.json(
          { error: "Missing Razorpay payment signature" },
          { status: 400 }
        );
      }
      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const suppliedSignature = Buffer.from(signature, "hex");
      const expectedSignatureBytes = Buffer.from(expectedSignature, "hex");
      if (
        !/^[a-f0-9]{64}$/i.test(signature) ||
        suppliedSignature.length !== expectedSignatureBytes.length ||
        !crypto.timingSafeEqual(suppliedSignature, expectedSignatureBytes)
      ) {
        return NextResponse.json(
          { error: "Payment signature verification failed" },
          { status: 400 }
        );
      }

      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const RAZORPAY_READ_TIMEOUT_MS = 10_000;
      const [order, fetchedPayment] = await Promise.all([
        withTimeout(
          razorpay.orders.fetch(orderId),
          RAZORPAY_READ_TIMEOUT_MS,
          "Razorpay order lookup"
        ),
        withTimeout(
          razorpay.payments.fetch(paymentId),
          RAZORPAY_READ_TIMEOUT_MS,
          "Razorpay payment lookup"
        ),
      ]);

      if (
        order.id !== orderId ||
        order.amount !== Math.round(amountInr * 100) ||
        order.currency !== "INR" ||
        String(order.notes?.user_id) !== user.id ||
        String(order.notes?.credits) !== String(credits) ||
        String(order.notes?.pack_name) !== packName
      ) {
        return NextResponse.json(
          { error: "Razorpay payment does not match this account and credit purchase." },
          { status: 400 }
        );
      }

      if (
        fetchedPayment.order_id !== orderId ||
        fetchedPayment.amount !== order.amount ||
        fetchedPayment.currency !== "INR"
      ) {
        return NextResponse.json(
          { error: "Razorpay payment does not match this account and credit purchase." },
          { status: 400 }
        );
      }

      let payment = fetchedPayment;
      if (payment.status === "authorized") {
        payment = await razorpay.payments.capture(paymentId, order.amount, order.currency);
      }
      if (payment.status !== "captured") {
        return NextResponse.json(
          { error: `Razorpay payment is not captured (status: ${payment.status}). No credits were added.` },
          { status: 402 }
        );
      }
    } else if (!orderId || !paymentId) {
      return NextResponse.json(
        { error: "Missing simulated order or payment ID" },
        { status: 400 }
      );
    } else if (getBackendMode() !== "local" || !simulated) {
      return NextResponse.json(
        { error: "Simulated payments are only available in local demo mode." },
        { status: 403 }
      );
    }

    const result = await recordCreditPurchase({
      userId: user.id,
      credits,
      amountInr,
      packName,
      orderId,
      paymentId,
    });

    return NextResponse.json({
      ok: true,
      credits_added: credits,
      amount_inr: amountInr,
      new_balance: result.new_balance,
      status: result.status,
    });
  } catch (err) {
    if (err instanceof ExternalTimeoutError) {
      return NextResponse.json(
        { error: "Razorpay verification timed out. Please try again shortly." },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification failed" },
      { status: 500 }
    );
  }
}
