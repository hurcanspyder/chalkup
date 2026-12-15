"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Coins, LogOut, Menu, Plus, X } from "lucide-react";
import { formatCredits } from "@/lib/pricing";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useWallet } from "./WalletProvider";

const NAV_LINKS = [
  { href: "/", label: "Find Students" },
  { href: "/tutors", label: "Find Instructors" },
  { href: "/post-requirement", label: "Post a Requirement" },
  { href: "/tutor/profile", label: "Instructor Profile" },
  { href: "/guides", label: "Learning Guides" },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, creditsBalance, openBuyCreditsModal, backendMode } = useWallet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  async function handleSignOut() {
    setAuthError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthError("Supabase authentication is not configured.");
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAuthError(error.message);
      return;
    }
    router.replace("/auth/sign-in");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Left: Chalkup Wordmark */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Image
              src="/chalkup-logo.png"
              alt="Chalkup"
              width={255}
              height={100}
              priority
              className="h-11 w-auto transition-opacity group-hover:opacity-80"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main Navigation">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#FAF9F6] text-[#191D1F] font-semibold"
                      : "text-[#475569] hover:text-[#191D1F] hover:bg-[#FAF9F6]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Credit Wallet Badge + Buy Credits CTA */}
        <div className="flex items-center gap-2.5">
          {user?.role === "tutor" && (
            <button
              type="button"
              onClick={() => openBuyCreditsModal()}
              title={`Signed in as ${user.full_name} — Click to view wallet & ledger`}
              className="inline-flex items-center gap-2 rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-1.5 text-sm font-semibold text-[#191D1F] hover:border-slate-300 transition-colors tabular-nums"
            >
              <Coins className="h-4 w-4 text-[#0F8014]" />
              <span>{formatCredits(creditsBalance)} Credits</span>
            </button>
          )}

          {user?.role === "tutor" && (
            <button
              type="button"
              onClick={() => openBuyCreditsModal()}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0F8014] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#0C6506] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Buy Credits</span>
            </button>
          )}

          {backendMode === "supabase" &&
            (user ? (
              <>
                <Link
                  href="/dashboard"
                  className="hidden sm:inline-flex rounded-[6px] border border-[#E5E7EB] px-3 py-1.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
                >
                  Dashboard
                </Link>
                <span
                  title={`Signed in as ${user.full_name} (${user.email}) — Auth ID: ${user.id}`}
                  className="hidden lg:inline max-w-36 truncate text-sm text-[#475569]"
                >
                  {user.full_name}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E7EB] px-3 py-1.5 text-sm font-semibold text-[#475569] hover:bg-[#FAF9F6]"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            ) : (
              <Link
                href="/auth/sign-in"
                className="rounded-[6px] border border-[#E5E7EB] px-3.5 py-1.5 text-sm font-semibold text-[#191D1F] hover:bg-[#FAF9F6]"
              >
                Sign in
              </Link>
            ))}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden rounded-[6px] border border-[#E5E7EB] p-1.5 text-[#475569] hover:text-[#191D1F]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {authError && (
        <p role="alert" className="mx-auto max-w-6xl px-4 pb-2 text-right text-xs text-red-700">
          {authError}
        </p>
      )}

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E7EB] bg-white px-4 py-3 space-y-1">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-[6px] px-3 py-2 text-sm font-medium ${
                  active
                    ? "bg-[#FAF9F6] text-[#191D1F] font-semibold"
                    : "text-[#475569] hover:bg-[#FAF9F6]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {backendMode === "supabase" && user && (
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="block rounded-[6px] px-3 py-2 text-sm font-medium text-[#475569] hover:bg-[#FAF9F6]"
            >
              Dashboard
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
