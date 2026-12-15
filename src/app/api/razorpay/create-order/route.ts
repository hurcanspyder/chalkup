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

function getOrderError(error: unknown): { message: string; status: number } {
  if (error instanceof Error) {
    return { message: error.message, status: 500 };
  }

  if (typeof error === "object" && error !== null) {
    const details = error as {
      statusCode?: unknown;
      error?: { description?: unknown; code?: unknown };
    };
    const description =
      typeof details.error?.description === "string"
        ? details.error.description
        : typeof details.error?.code === "string"
          ? details.error.code
          : null;
    const status =
      typeof details.statusCode === "number" &&
      details.statusCode >= 400 &&
      details.statusCode <= 599
        ? details.statusCode
        : 500;

    if (description) {
      return { message: `Razorpay: ${description}`, status };
    }
  }

  console.error("Unexpected Razorpay order creation error:", error);
  return {
    message: "Unexpected error while creating the Razorpay order. Check the server logs.",
    status: 500,
  };
}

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
    const failure = getOrderError(err);
    return NextResponse.json({ error: failure.message }, { status: failure.status });
  }
}
