"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Unlock,
  X,
} from "lucide-react";
import {
  buildWhatsAppLink,
  formatBudgetBadge,
  formatCredits,
  formatRelativeTime,
} from "@/lib/pricing";
import type { StudentRequestPublic } from "@/lib/types";
import { Avatar } from "./Avatar";
import { useWallet } from "./WalletProvider";

export function StudentDetailModal({
  request,
  onClose,
  onUnlocked,
}: {
  request: StudentRequestPublic | null;
  onClose: () => void;
  onUnlocked: (
    requestId: string,
    contact: { full_name: string; phone: string; email: string }
  ) => void;
}) {
  const {
    creditsBalance,
    openBuyCreditsModal,
    updateBalanceLocal,
    refreshWallet,
  } = useWallet();

  const [unlocking, setUnlocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!request) return null;

  const hasEnoughCredits = creditsBalance >= request.unlock_cost;

  async function handleUnlockContact() {
    if (!request) return;
    setErrorMsg(null);

    if (!hasEnoughCredits) {
      openBuyCreditsModal(request.unlock_cost);
      return;
    }

    setUnlocking(true);
    try {
      const res = await fetch(`/api/requests/${request.id}/unlock`, {
        method: "POST",
      });
      const data = await res.json();

      if (res.status === 402 || data.status === "insufficient_credits") {
        openBuyCreditsModal(data.required ?? request.unlock_cost);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || "Unable to unlock contact");
      }

      if (typeof data.new_balance === "number") {
        updateBalanceLocal(data.new_balance);
      }
      await refreshWallet();

      if (data.contact) {
        onUnlocked(request.id, data.contact);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to unlock contact");
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-detail-title"
    >
      <div className="w-full max-w-2xl rounded-[8px] border border-[#E5E7EB] bg-white shadow-xl overflow-hidden my-auto">
        {/* Top bar */}
        <div className="flex items-start justify-between border-b border-[#E5E7EB] bg-[#FAF9F6] px-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar name={request.student_display_name} size="md" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#191D1F]">
                  {request.student_display_name}
                </span>
                <span className="text-xs text-[#475569]">•</span>
                <span className="inline-flex items-center gap-1 text-xs text-[#475569]">
                  <MapPin className="h-3.5 w-3.5 text-[#475569]" />
                  {request.city} ({request.mode})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#475569]">
                {formatRelativeTime(request.created_at)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1.5 text-[#475569] hover:bg-[#E5E7EB]/60 hover:text-[#191D1F]"
            aria-label="Close requirement details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Headline & Budget */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center rounded-[6px] bg-emerald-50 border border-emerald-200 px-3 py-1 text-sm font-bold text-[#0F8014] tabular-nums">
                {formatBudgetBadge(request.budget_amount, request.budget_frequency)}
              </span>

              {request.is_unlocked ? (
                <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-[#0F8014]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Contact Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#FAF9F6] border border-[#E5E7EB] px-2.5 py-1 text-xs font-semibold text-[#191D1F] tabular-nums">
                  <Coins className="h-3.5 w-3.5 text-[#0F8014]" />
                  {formatCredits(request.unlock_cost)} Credits to Unlock
                </span>
              )}
            </div>

            <h2
              id="student-detail-title"
              className="mt-3 text-xl font-bold text-[#191D1F] leading-snug"
            >
              {request.headline}
            </h2>

            <p className="mt-2.5 text-[15px] leading-relaxed text-[#475569]">
              {request.description}
            </p>
          </div>

          {/* Subjects & Schedule metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[8px] border border-[#E5E7EB] bg-[#FAF9F6] p-4">
            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Preferred Timings
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#191D1F]">
                  {request.preferred_timings}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <GraduationCap className="h-4 w-4 text-[#475569] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Academic / Skill Level
                </p>
                <p className="mt-0.5 text-sm font-medium text-[#191D1F]">
                  {request.level}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {request.subjects.map((subject) => (
              <span
                key={subject}
                className="rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#191D1F]"
              >
                {subject}
              </span>
            ))}
          </div>

          {/* Protected Contact Details Box */}
          <div
            className={`rounded-[8px] border p-5 ${
              request.is_unlocked
                ? "border-emerald-200 bg-emerald-50/40"
                : "border-[#E5E7EB] bg-[#FAF9F6]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {request.is_unlocked ? (
                  <Unlock className="h-4 w-4 text-[#0F8014]" />
                ) : (
                  <Lock className="h-4 w-4 text-[#475569]" />
                )}
                <h3 className="text-sm font-bold text-[#191D1F]">
                  Student Contact Details
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 text-xs text-[#475569]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F8014]" />
                Verified Lead
              </span>
            </div>

            {errorMsg && (
              <div className="mt-3 rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            {request.is_unlocked && request.unlocked_contact ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-3">
                    <p className="text-xs text-[#475569]">Phone Number</p>
                    <a
                      href={`tel:${request.unlocked_contact.phone.replace(/\s+/g, "")}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#191D1F] hover:text-[#0F8014]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#0F8014]" />
                      {request.unlocked_contact.phone}
                    </a>
                  </div>
                  <div className="rounded-[6px] border border-[#E5E7EB] bg-white p-3">
                    <p className="text-xs text-[#475569]">Email Address</p>
                    <a
                      href={`mailto:${request.unlocked_contact.email}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#191D1F] hover:text-[#0F8014] break-all"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#0F8014] shrink-0" />
                      {request.unlocked_contact.email}
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-[#475569]">
                    Full name:{" "}
                    <span className="font-semibold text-[#191D1F]">
                      {request.unlocked_contact.full_name}
                    </span>{" "}
                    • Permanently unlocked for your account
                  </p>
                  <a
                    href={buildWhatsAppLink(
                      request.unlocked_contact.phone,
                      request.unlocked_contact.full_name,
                      request.headline
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-[6px] bg-[#0F8014] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0C6506] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Chat
                  </a>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2.5">
                    <p className="text-xs text-[#475569]">Phone Number (Protected)</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#191D1F] tracking-wide">
                      {request.masked_phone}
                    </p>
                  </div>
                  <div className="rounded-[6px] border border-[#E5E7EB] bg-white px-3.5 py-2.5">
                    <p className="text-xs text-[#475569]">Email Address (Protected)</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#191D1F]">
                      {request.masked_email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#475569]">
                    Your balance:{" "}
                    <span className="font-semibold text-[#191D1F] tabular-nums">
                      {formatCredits(creditsBalance)} Credits
                    </span>
                    {!hasEnoughCredits && (
                      <span className="ml-1 text-amber-700 font-medium">
                        (Need {formatCredits(request.unlock_cost - creditsBalance)} more)
                      </span>
                    )}
                  </p>

                  <button
                    type="button"
                    disabled={unlocking}
                    onClick={handleUnlockContact}
                    className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#0F8014] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0C6506] disabled:opacity-60 transition-colors"
                  >
                    <Unlock className="h-4 w-4" />
                    {unlocking
                      ? "Unlocking Contact..."
                      : hasEnoughCredits
                      ? `Unlock Phone Number & Email (Costs ${formatCredits(
                          request.unlock_cost
                        )} Credits)`
                      : `Buy Credits to Unlock (Costs ${formatCredits(
                          request.unlock_cost
                        )} Credits)`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
