"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { CreditTransaction, UserProfile } from "@/lib/types";
import { roundToOneDecimal } from "@/lib/pricing";

const BuyCreditsModal = dynamic(
  () => import("./BuyCreditsModal").then((module) => module.BuyCreditsModal),
  { ssr: false }
);

interface WalletContextValue {
  user: UserProfile | null;
  creditsBalance: number;
  transactions: CreditTransaction[];
  backendMode: "supabase" | "local";
  isBuyModalOpen: boolean;
  recommendedMinimumCredits: number | null;
  openBuyCreditsModal: (minCreditsNeeded?: number) => void;
  closeBuyCreditsModal: () => void;
  updateBalanceLocal: (newBalance: number) => void;
  refreshWallet: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | undefined>(undefined);

export function WalletProvider({
  children,
  initialUser,
  initialTransactions,
  backendMode,
}: {
  children: React.ReactNode;
  initialUser: UserProfile | null;
  initialTransactions: CreditTransaction[];
  backendMode: "supabase" | "local";
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [transactions, setTransactions] =
    useState<CreditTransaction[]>(initialTransactions);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [recommendedMinimumCredits, setRecommendedMinimumCredits] = useState<
    number | null
  >(null);

  const openBuyCreditsModal = useCallback((minCreditsNeeded?: number) => {
    setRecommendedMinimumCredits(minCreditsNeeded ?? null);
    setIsBuyModalOpen(true);
  }, []);

  const closeBuyCreditsModal = useCallback(() => {
    setIsBuyModalOpen(false);
    setRecommendedMinimumCredits(null);
  }, []);

  const updateBalanceLocal = useCallback((newBalance: number) => {
    setUser((prev) =>
      prev
        ? { ...prev, credits_balance: roundToOneDecimal(newBalance) }
        : prev
    );
  }, []);

  const refreshWallet = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.user) setUser(data.user);
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const contextValue = useMemo<WalletContextValue>(
    () => ({
      user,
      creditsBalance: user ? roundToOneDecimal(user.credits_balance) : 0,
      transactions,
      backendMode,
      isBuyModalOpen,
      recommendedMinimumCredits,
      openBuyCreditsModal,
      closeBuyCreditsModal,
      updateBalanceLocal,
      refreshWallet,
    }),
    [
      backendMode,
      closeBuyCreditsModal,
      isBuyModalOpen,
      openBuyCreditsModal,
      recommendedMinimumCredits,
      refreshWallet,
      transactions,
      updateBalanceLocal,
      user,
    ]
  );

  return (
    <WalletContext.Provider value={contextValue}>
      {children}
      {isBuyModalOpen && <BuyCreditsModal />}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside WalletProvider");
  }
  return ctx;
}
