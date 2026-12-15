import { BadgeCheck } from "lucide-react";
import type { InstructorVerificationSummary } from "@/lib/types";

const LABELS: Record<InstructorVerificationSummary["verification_type"], string> = {
  email: "Email",
  phone: "Phone",
  identity: "Identity",
  qualification: "Qualification",
  certification: "Certification",
};

export function VerificationBadges({
  verifications,
}: {
  verifications: InstructorVerificationSummary[] | undefined;
}) {
  const verifiedTypes = Array.from(
    new Set(
      (verifications ?? [])
        .filter((verification) => verification.status === "verified")
        .map((verification) => verification.verification_type)
    )
  );
  if (verifiedTypes.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {verifiedTypes.map((type) => (
        <span
          key={type}
          className="inline-flex items-center gap-1 rounded-[6px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#0F8014]"
        >
          <BadgeCheck className="h-3.5 w-3.5" />
          {LABELS[type]} verified
        </span>
      ))}
    </div>
  );
}
