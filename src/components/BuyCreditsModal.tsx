"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Coins,
  CreditCard,
  History,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  calculateCustomCredits,
  CREDIT_PACKS,
  CREDITS_PER_RUPEE,
  formatCredits,
  formatInr,
  MIN_CUSTOM_TOPUP_INR,
} from "@/lib/pricing";
import { useWallet } from "./WalletProvider";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

interface SimulatedOrder {
  orderId: string;
  amountInr: number;
  credits: number;
  packName: string;
  packId: string;
  customAmountInr?: number;
}

export function BuyCreditsModal() {
  const {
    isBuyModalOpen,
    closeBuyCreditsModal,
    creditsBalance,
    recommendedMinimumCredits,
    updateBalanceLocal,
    refreshWallet,
    transactions,
    backendMode,
  } = useWallet();

  const [selectedPackId, setSelectedPackId] = useState<string>("standard");
  const [customRupees, setCustomRupees] = useState<string>("150");
  const [activeTab, setActiveTab] = useState<"packs" | "history">("packs");
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [simulatedOrder, setSimulatedOrder] = useState<SimulatedOrder | null>(null);
  const [simMethod, setSimMethod] = useState<"upi" | "card" | "netbanking">("upi");

  function handleClose() {
    setSimulatedOrder(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setActiveTab("packs");
    closeBuyCreditsModal();
  }

  const parsedCustomAmount = Number(customRupees);
  const customCredits = useMemo(
    () => calculateCustomCredits(parsedCustomAmount),
    [parsedCustomAmount]
  );

  const selectedSummary = useMemo(() => {
    if (selectedPackId === "custom") {
      return {
        label: `Custom Top-Up`,
        amountInr: Number.isFinite(parsedCustomAmount) ? parsedCustomAmount : 0,
        credits: customCredits,
        valid: Number.isFinite(parsedCustomAmount) && parsedCustomAmount >= MIN_CUSTOM_TOPUP_INR,
      };
    }
    const pack = CREDIT_PACKS.find((p) => p.id === selectedPackId) ?? CREDIT_PACKS[1];
    return {
      label: pack.name,
      amountInr: pack.amountInr,
      credits: pack.totalCredits,
      valid: true,
    };
  }, [selectedPackId, parsedCustomAmount, customCredits]);

  if (!isBuyModalOpen) return null;

  async function loadRazorpayScript(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (window.Razorpay) return true;
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function handleInitiateCheckout() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedSummary.valid) {
      setErrorMsg(`Minimum custom top-up is ₹${MIN_CUSTOM_TOPUP_INR}.`);
      return;
    }

    setLoadingOrder(true);
    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId: selectedPackId,
          customAmountInr: selectedPackId === "custom" ? parsedCustomAmount : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create Razorpay order");
      }

      if (data.mode === "simulated") {
        setSimulatedOrder({
          orderId: data.orderId,
          amountInr: data.amountInr,
          credits: data.credits,
          packName: data.packName,
          packId: selectedPackId,
          customAmountInr: selectedPackId === "custom" ? parsedCustomAmount : undefined,
        });
        setLoadingOrder(false);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay Checkout SDK.");
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amountPaise,
        currency: "INR",
        name: "Chalkup",
        description: `${data.packName} (${data.credits} Credits)`,
        order_id: data.orderId,
        prefill: data.prefill,
        theme: { color: "#0F8014" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setVerifying(true);
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                packId: selectedPackId,
                customAmountInr:
                  selectedPackId === "custom" ? parsedCustomAmount : undefined,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.error || "Verification failed");
            updateBalanceLocal(verifyData.new_balance);
            await refreshWallet();
            setSuccessMsg(
              `Added ${formatCredits(verifyData.credits_added)} Credits! New balance: ${formatCredits(
                verifyData.new_balance
              )} Credits.`
            );
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Payment verification failed");
          } finally {
            setVerifying(false);
          }
        },
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoadingOrder(false);
    }
  }

  async function handleConfirmSimulatedPayment() {
    if (!simulatedOrder) return;
    setVerifying(true);
    setErrorMsg(null);
    try {
      const simPaymentId = `pay_sim_${Date.now()}`;
      const res = await fetch("/api/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simulated: true,
          razorpay_order_id: simulatedOrder.orderId,
          razorpay_payment_id: simPaymentId,
          razorpay_signature: "simulated_verified",
          packId: simulatedOrder.packId,
          customAmountInr: simulatedOrder.customAmountInr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to credit wallet");
      updateBalanceLocal(data.new_balance);
      await refreshWallet();
      setSimulatedOrder(null);
      setSuccessMsg(
        `Payment successful! Added ${formatCredits(data.credits_added)} Credits to your wallet.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Simulated checkout failed");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="buy-credits-title"
    >
      <div className="w-full max-w-2xl rounded-[8px] border border-[#E5E7EB] bg-white shadow-xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E5E7EB] bg-[#FAF9F6] px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#E6F3E2] text-[#0F8014]">
                <Coins className="h-4 w-4" />
              </span>
              <h2 id="buy-credits-title" className="text-lg font-bold text-[#191D1F]">
                Buy Chalkup Credits
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#475569]">
              Standard rate: <span className="font-semibold text-[#191D1F]">{CREDITS_PER_RUPEE} Credits = ₹1</span>{" "}
              • Current wallet:{" "}
              <span className="font-semibold text-[#0F8014] tabular-nums">
                {formatCredits(creditsBalance)} Credits
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-[6px] p-1.5 text-[#475569] hover:bg-[#E5E7EB]/60 hover:text-[#191D1F] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 bg-white">
          <div className="flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab("packs")}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === "packs"
                  ? "border-[#0F8014] text-[#191D1F]"
                  : "border-transparent text-[#475569] hover:text-[#191D1F]"
              }`}
            >
              Credit Packs & Custom Top-Up
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`py-3 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5 ${
                activeTab === "history"
                  ? "border-[#0F8014] text-[#191D1F]"
                  : "border-transparent text-[#475569] hover:text-[#191D1F]"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Wallet Ledger ({transactions.length})
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto">
          {recommendedMinimumCredits !== null && recommendedMinimumCredits > creditsBalance && (
            <div className="mb-4 rounded-[6px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              You need at least{" "}
              <span className="font-semibold">{formatCredits(recommendedMinimumCredits)} Credits</span>{" "}
              to unlock that student contact. Top up below to unlock immediately.
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 rounded-[6px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-center gap-2.5 rounded-[6px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F8014]" />
              <span>{successMsg}</span>
            </div>
          )}

          {activeTab === "history" ? (
            <div className="space-y-2.5">
              {transactions.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#475569]">
                  No credit transactions yet.
                </p>
              ) : (
                transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#191D1F]">{tx.description}</p>
                      <p className="text-xs text-[#475569]">
                        {new Date(tx.created_at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                        {tx.razorpay_payment_id ? ` • ${tx.razorpay_payment_id}` : ""}
                      </p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p
                        className={`text-sm font-bold ${
                          tx.amount_credits >= 0 ? "text-[#0F8014]" : "text-[#191D1F]"
                        }`}
                      >
                        {tx.amount_credits >= 0 ? "+" : ""}
                        {formatCredits(tx.amount_credits)} Cr
                      </p>
                      {tx.amount_inr > 0 && (
                        <p className="text-xs text-[#475569]">₹{formatInr(tx.amount_inr)}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : simulatedOrder ? (
            /* Simulated Razorpay Checkout Panel */
            <div className="rounded-[8px] border border-[#E5E7EB] bg-[#FAF9F6] p-5">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3.5">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-[6px] bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                    Razorpay Test Checkout (Simulated Mode)
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-[#191D1F]">
                    {simulatedOrder.packName}
                  </h3>
                  <p className="text-xs text-[#475569]">Order ID: {simulatedOrder.orderId}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-[#191D1F] tabular-nums">
                    ₹{formatInr(simulatedOrder.amountInr)}
                  </p>
                  <p className="text-xs font-semibold text-[#0F8014] tabular-nums">
                    +{formatCredits(simulatedOrder.credits)} Credits
                  </p>
                </div>
              </div>

              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Choose Simulated Payment Method
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                {[
                  { id: "upi", label: "UPI / QR", icon: Smartphone },
                  { id: "card", label: "Card", icon: CreditCard },
                  { id: "netbanking", label: "Netbanking", icon: ShieldCheck },
                ].map((method) => {
                  const Icon = method.icon;
                  const active = simMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSimMethod(method.id as "upi" | "card" | "netbanking")}
                      className={`flex items-center justify-center gap-2 rounded-[6px] border px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "border-[#0F8014] bg-white text-[#191D1F] ring-1 ring-[#0F8014]"
                          : "border-[#E5E7EB] bg-white text-[#475569] hover:border-slate-300"
                      }`}
                    >
                      <Icon className="h-4 w-4 text-[#0F8014]" />
                      {method.label}
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-[#475569]">
                Razorpay API keys are not configured, so this is a local-only demo payment.
                It cannot add credits to a Supabase wallet.
              </p>

              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSimulatedOrder(null)}
                  className="rounded-[6px] border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-slate-50"
                >
                  Back to Packs
                </button>
                <button
                  type="button"
                  disabled={verifying || backendMode !== "local"}
                  onClick={handleConfirmSimulatedPayment}
                  className="inline-flex items-center gap-2 rounded-[6px] bg-[#0F8014] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
                >
                  <Lock className="h-4 w-4" />
                  {verifying
                    ? "Verifying Payment..."
                    : `Pay ₹${formatInr(simulatedOrder.amountInr)} & Add ${formatCredits(
                        simulatedOrder.credits
                      )} Credits`}
                </button>
              </div>
            </div>
          ) : (
            /* Credit Packs + Custom Top-Up */
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CREDIT_PACKS.map((pack) => {
                  const selected = selectedPackId === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedPackId(pack.id)}
                      className={`text-left rounded-[8px] border p-4 transition-all ${
                        selected
                          ? "border-[#0F8014] bg-[#FFFBEB]/60 ring-1 ring-[#0F8014]"
                          : "border-[#E5E7EB] bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#191D1F]">{pack.name}</span>
                        {pack.badge && (
                          <span className="inline-flex items-center gap-1 rounded-[6px] bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-[#0F8014]">
                            <Sparkles className="h-3 w-3" />
                            {pack.badge}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="text-2xl font-bold text-[#191D1F] tabular-nums">
                          {formatCredits(pack.totalCredits)}{" "}
                          <span className="text-sm font-semibold text-[#475569]">Credits</span>
                        </span>
                        <span className="text-base font-bold text-[#0F8014] tabular-nums">
                          ₹{formatInr(pack.amountInr)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#475569]">{pack.description}</p>
                    </button>
                  );
                })}
              </div>

              {/* Custom Top-Up Option */}
              <div
                onClick={() => setSelectedPackId("custom")}
                className={`mt-4 cursor-pointer rounded-[8px] border p-4 transition-all ${
                  selectedPackId === "custom"
                    ? "border-[#0F8014] bg-[#FFFBEB]/60 ring-1 ring-[#0F8014]"
                    : "border-[#E5E7EB] bg-[#FAF9F6] hover:border-slate-300"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#191D1F]">
                        Custom Top-Up
                      </span>
                      <span className="text-xs text-[#475569]">
                        (Min ₹{MIN_CUSTOM_TOPUP_INR} • 1.2 Credits / ₹1)
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569]">
                      Enter any rupee amount to buy exact credits for your upcoming leads.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#475569]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={MIN_CUSTOM_TOPUP_INR}
                        step="1"
                        value={customRupees}
                        onFocus={() => setSelectedPackId("custom")}
                        onChange={(e) => {
                          setSelectedPackId("custom");
                          setCustomRupees(e.target.value);
                        }}
                        className="w-28 rounded-[6px] border border-[#E5E7EB] bg-white py-2 pl-7 pr-3 text-sm font-semibold text-[#191D1F] tabular-nums focus:border-[#0F8014] focus:outline-none"
                        aria-label="Custom top-up amount in INR"
                      />
                    </div>
                    <div className="text-right min-w-[105px]">
                      <span className="block text-xs text-[#475569]">You receive</span>
                      <span className="text-sm font-bold text-[#0F8014] tabular-nums">
                        {customCredits > 0 ? `${formatCredits(customCredits)} Credits` : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Action */}
              <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4">
                <div className="flex items-center gap-2 text-xs text-[#475569]">
                  <ShieldCheck className="h-4 w-4 text-[#0F8014]" />
                  <span>Secured by Razorpay INR Checkout • Instant wallet credit</span>
                </div>
                <button
                  type="button"
                  disabled={loadingOrder || !selectedSummary.valid}
                  onClick={handleInitiateCheckout}
                  className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#0F8014] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] disabled:opacity-50 transition-colors"
                >
                  <CreditCard className="h-4 w-4" />
                  {loadingOrder
                    ? "Preparing Order..."
                    : `Proceed to Pay ₹${formatInr(selectedSummary.amountInr)} (${formatCredits(
                        selectedSummary.credits
                      )} Credits)`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
