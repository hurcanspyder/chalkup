import type { Metadata } from "next";
import "./globals.css";
import { getActiveUser, getBackendMode, listCreditTransactions } from "@/lib/db";
import { WalletProvider } from "@/components/WalletProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BuyCreditsModal } from "@/components/BuyCreditsModal";

export const metadata: Metadata = {
  verification: {
    google: "fDeY8XlGRvDzUkHfZgiykjjn-1xmPSoIK22k1pJwhkY",
  },
  metadataBase: new URL("https://chalkup.online"),
  title: {
    default: "Chalkup — Find Tutors and Tutoring Students in India",
    template: "%s | Chalkup",
  },
  description:
    "Find online and in-person tutors, or connect with students seeking lessons across India. Explore subject-based tutor profiles and tutoring requests on Chalkup.",
  applicationName: "Chalkup",
  openGraph: {
    type: "website",
    url: "https://chalkup.online",
    siteName: "Chalkup",
    title: "Chalkup — Find Tutors and Tutoring Students in India",
    description:
      "Find tutors by subject or explore tutoring requests from students across India.",
    images: [
      {
        url: "/chalkup-logo.png",
        width: 1165,
        height: 456,
        alt: "Chalkup tutoring marketplace",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Chalkup — Peer-to-Peer Tutoring Marketplace",
    description:
      "Find online and in-person tutors, or connect with students seeking lessons across India.",
    images: ["/chalkup-logo.png"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Chalkup",
  url: "https://chalkup.online",
  logo: "https://chalkup.online/icon.png",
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
      <body className="min-h-full flex flex-col bg-[#FAF9F6] text-[#191D1F]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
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
