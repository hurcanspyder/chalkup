import React from "react";

const AVATAR_TONES = [
  "bg-[#E6F3E2] text-[#0C6506] border-[#B7DCAA]",
  "bg-[#D1FAE5] text-[#0C6506] border-[#B7DCAA]",
  "bg-[#E2E8F0] text-[#191D1F] border-[#CBD5E1]",
  "bg-[#E6F3E2] text-[#0C6506] border-[#B7DCAA]",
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
  loading = "lazy",
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  loading?: "eager" | "lazy";
}) {
  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "md"
      ? "h-11 w-11 text-sm"
      : size === "lg"
      ? "h-14 w-14 text-base"
      : "h-20 w-20 text-xl";
  const imageSize = size === "sm" ? 36 : size === "md" ? 44 : size === "lg" ? 56 : 80;

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        width={imageSize}
        height={imageSize}
        loading={loading}
        decoding="async"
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
