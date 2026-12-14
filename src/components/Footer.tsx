import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-jakarta)] text-base font-bold text-[#1E293B]">
            Chalk<span className="text-[#D97706]">up</span>
          </p>
          <p className="mt-1 text-sm text-[#475569]">
            Direct peer-to-peer tutoring marketplace for verified educators and learners.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-[#475569]">
          <Link href="/" className="hover:text-[#1E293B]">
            Find Students
          </Link>
          <Link href="/tutors" className="hover:text-[#1E293B]">
            Browse Tutors
          </Link>
          <Link href="/post-requirement" className="hover:text-[#1E293B]">
            Post a Requirement
          </Link>
          <Link href="/tutor/profile" className="hover:text-[#1E293B]">
            Tutor Profile
          </Link>
        </div>
      </div>
    </footer>
  );
}
