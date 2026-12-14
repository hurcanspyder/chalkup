import type { Metadata } from "next";
import "./globals.css";
import { getActiveUser, getBackendMode, listCreditTransactions } from "@/lib/db";
import { WalletProvider } from "@/components/WalletProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BuyCreditsModal } from "@/components/BuyCreditsModal";

export const metadata: Metadata = {
  title: "Chalkup — Peer-to-Peer Tutoring Marketplace",
  description:
    "Connect directly with verified educators and motivated students across India. Browse live learning requirements, unlock verified leads, or book trusted 1-on-1 tutors.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getActiveUser();
  const transactions = user ? await listCreditTransactions(user.id) : [];
  const backendMode = getBackendMode();

  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Source+Sans+3:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAF9F6] text-[#1E293B]">
        <WalletProvider
          key={user?.id ?? "signed-out"}
          initialUser={user}
          initialTransactions={transactions}
          backendMode={backendMode}
        >
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <BuyCreditsModal />
        </WalletProvider>
      </body>
    </html>
  );
}
