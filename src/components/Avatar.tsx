import React from "react";

const AVATAR_TONES = [
  "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  "bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0]",
  "bg-[#E2E8F0] text-[#1E293B] border-[#CBD5E1]",
  "bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]",
  "bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]",
  "bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]",
];

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s+/i, "")
    .trim()
    .split(/\s+/);
  if (parts.length === 0) return "CU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash);
}

export function Avatar({
  name,
  src,
  size = "md",
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "md"
      ? "h-11 w-11 text-sm"
      : size === "lg"
      ? "h-14 w-14 text-base"
      : "h-20 w-20 text-xl";

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-[#E5E7EB] shrink-0 bg-white`}
      />
    );
  }

  const tone = AVATAR_TONES[getToneIndex(name)];
  return (
    <div
      aria-label={name}
      className={`${sizeClass} ${tone} rounded-full border flex items-center justify-center font-semibold tracking-tight shrink-0 select-none`}
    >
      {getInitials(name)}
    </div>
  );
}
