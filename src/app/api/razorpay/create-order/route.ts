import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getActiveUser, getBackendMode } from "@/lib/db";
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
    if (user.role !== "tutor") {
      return NextResponse.json(
        { error: "Only tutor accounts can purchase credits." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const packId = body.packId as string | undefined;
    const customAmountInr = body.customAmountInr ? Number(body.customAmountInr) : undefined;

    let amountInr = 0;
    let credits = 0;
    let packName = "";

    if (packId && packId !== "custom") {
      const pack = CREDIT_PACKS.find((p) => p.id === packId);
      if (!pack) {
        return NextResponse.json({ error: "Invalid credit pack selected" }, { status: 400 });
      }
      amountInr = pack.amountInr;
      credits = pack.totalCredits;
      packName = pack.name;
    } else if (typeof customAmountInr === "number") {
      if (!Number.isFinite(customAmountInr) || customAmountInr < MIN_CUSTOM_TOPUP_INR) {
        return NextResponse.json(
          { error: `Minimum custom top-up is ₹${MIN_CUSTOM_TOPUP_INR}.` },
          { status: 400 }
        );
      }
      amountInr = roundToOneDecimal(customAmountInr);
      credits = calculateCustomCredits(amountInr);
      packName = `Custom Top-Up (₹${amountInr})`;
    } else {
      return NextResponse.json({ error: "Select a pack or custom amount" }, { status: 400 });
    }

    const amountPaise = Math.round(amountInr * 100);
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (Boolean(keyId) !== Boolean(keySecret)) {
      return NextResponse.json(
        { error: "Configure both NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET." },
        { status: 503 }
      );
    }

    if (keyId && keySecret) {
      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: `chk_${Date.now()}`,
        notes: {
          user_id: user.id,
          credits: String(credits),
          pack_name: packName,
        },
      });

      return NextResponse.json({
        mode: "razorpay",
        keyId,
        orderId: order.id,
        amountInr,
        amountPaise,
        credits,
        packName,
        prefill: {
          name: user.full_name,
          email: user.email,
        },
      });
    }

    if (getBackendMode() === "supabase") {
      return NextResponse.json(
        { error: "Live payments are not configured. Add your Razorpay API keys to .env.local." },
        { status: 503 }
      );
    }

    // Simulated Checkout mode when Razorpay API keys are not configured
    const simulatedOrderId = `order_sim_${crypto.randomBytes(6).toString("hex")}`;
    return NextResponse.json({
      mode: "simulated",
      keyId: "rzp_test_simulated",
      orderId: simulatedOrderId,
      amountInr,
      amountPaise,
      credits,
      packName,
      prefill: {
        name: user.full_name,
        email: user.email,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create order" },
      { status: 500 }
    );
  }
}
