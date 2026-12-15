import type { BudgetFrequency, InstructorPricingUnit } from "./types";

export const CREDITS_PER_RUPEE = 1.2;
export const MIN_CUSTOM_TOPUP_INR = 50;

export interface CreditPack {
  id: string;
  name: string;
  amountInr: number;
  baseCredits: number;
  bonusCredits: number;
  totalCredits: number;
  badge?: string;
  description: string;
}

export const CREDIT_PACKS: CreditPack[] = [
  {
    id: "starter",
    name: "Starter Pack",
    amountInr: 100,
    baseCredits: 120,
    bonusCredits: 0,
    totalCredits: 120,
    description: "Great for unlocking 2–4 local or online leads",
  },
  {
    id: "standard",
    name: "Standard Pack",
    amountInr: 250,
    baseCredits: 300,
    bonusCredits: 20,
    totalCredits: 320,
    badge: "Popular",
    description: "300 Base + 20 Bonus Credits for active tutors",
  },
  {
    id: "pro",
    name: "Pro Pack",
    amountInr: 500,
    baseCredits: 600,
    bonusCredits: 60,
    totalCredits: 660,
    badge: "Best Value",
    description: "600 Base + 60 Bonus Credits for steady outreach",
  },
  {
    id: "academy",
    name: "Academy Pack",
    amountInr: 1000,
    baseCredits: 1200,
    bonusCredits: 150,
    totalCredits: 1350,
    description: "1,200 Base + 150 Bonus Credits for coaching teams",
  },
];

/** Round to 1 decimal place to match PostgreSQL NUMERIC(10, 1). */
export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatCredits(credits: number): string {
  const rounded = roundToOneDecimal(credits);
  return Number.isInteger(rounded) ? rounded.toLocaleString("en-IN") : rounded.toFixed(1);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 1,
  }).format(amount);
}

export function formatInstructorRate(
  amount: number,
  unit: InstructorPricingUnit = "hour",
  sessionDurationMinutes?: number | null
): string {
  if (unit === "session") {
    const duration = sessionDurationMinutes
      ? ` (${sessionDurationMinutes} min)`
      : "";
    return `₹${formatInr(amount)} / session${duration}`;
  }
  return `₹${formatInr(amount)} / hour`;
}

export function calculateCustomCredits(amountInr: number): number {
  if (!Number.isFinite(amountInr) || amountInr < MIN_CUSTOM_TOPUP_INR) return 0;
  return roundToOneDecimal(amountInr * CREDITS_PER_RUPEE);
}

/**
 * Scales unlock cost across 30 / 60 / 120 Credits based on student budget & frequency:
 * - 30 Credits: under ₹300/hr (or small monthly/fixed under ₹2,500)
 * - 60 Credits: ₹300–₹700/hr (or monthly/fixed ₹2,500–₹5,499)
 * - 120 Credits: high-budget hourly (> ₹700/hr) or high-budget monthly/project leads (>= ₹5,500)
 */
export function calculateUnlockCost(
  budgetAmount: number,
  budgetFrequency: BudgetFrequency
): number {
  if (budgetFrequency === "Per Hour") {
    if (budgetAmount < 300) return 30;
    if (budgetAmount <= 700) return 60;
    return 120;
  }
  if (budgetAmount < 2500) return 30;
  if (budgetAmount < 5500) return 60;
  return 120;
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    const lastTwo = digits.slice(-2);
    const prefix = digits.startsWith("91") && digits.length === 12 ? `+91 ${digits.slice(2, 4)}` : digits.slice(0, 2);
    return `${prefix}XXX-XXX${lastTwo}`;
  }
  return "+91 98XXX-XXX00";
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "s****@email.com";
  return `${local[0]}****@${domain}`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.max(1, Math.floor(diffMs / 60000));
  if (minutes < 60) return `Posted ${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Posted ${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Posted ${days} day${days === 1 ? "" : "s"} ago`;
  return `Posted on ${new Date(isoDate).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  })}`;
}

export function formatBudgetBadge(amount: number, frequency: BudgetFrequency): string {
  const formatted = `₹${formatInr(amount)}`;
  if (frequency === "Per Hour") return `${formatted} / hour`;
  if (frequency === "Per Month") return `${formatted} / month`;
  return `${formatted} Fixed`;
}

export function buildWhatsAppLink(phone: string, studentName: string, headline: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hi ${studentName}, I saw your tutoring requirement on Chalkup ("${headline}") and would love to help. When is a good time to connect?`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}
