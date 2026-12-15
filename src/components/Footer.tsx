import React from "react";
import Image from "next/image";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#E5E7EB] bg-white mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <Link href="/" aria-label="Chalkup home">
            <Image
              src="/chalkup-logo.png"
              alt="Chalkup"
              width={204}
              height={80}
              className="h-10 w-auto"
            />
          </Link>
          <p className="mt-1 text-sm text-[#475569]">
            Direct peer-to-peer learning marketplace for instructors and learners.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-[#475569]">
          <Link href="/" className="hover:text-[#191D1F]">
            Find Students
          </Link>
          <Link href="/tutors" className="hover:text-[#191D1F]">
            Browse Tutors
          </Link>
          <Link href="/post-requirement" className="hover:text-[#191D1F]">
            Post a Requirement
          </Link>
          <Link href="/tutor/profile" className="hover:text-[#191D1F]">
            Tutor Profile
          </Link>
          <Link href="/guides" className="hover:text-[#191D1F]">
            Learning Guides
          </Link>
        </div>
      </div>
    </footer>
  );
}
