import type { Metadata } from "next";
import Script from "next/script";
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
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { url: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  title: {
    default: "ChalkUp — Find Instructors and Learn New Skills",
    template: "%s | Chalkup",
  },
  description:
    "Explore instructor profiles, compare online and in-person teaching, and connect with learners through ChalkUp’s skill-based learning marketplace in India.",
  applicationName: "Chalkup",
  openGraph: {
    type: "website",
    url: "https://chalkup.online",
    siteName: "Chalkup",
    title: "ChalkUp — Find Instructors and Learn New Skills",
    description:
      "Compare educator profiles and browse current learning requirements by skill, location, and teaching format.",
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
    title: "ChalkUp — Peer-to-Peer Learning Marketplace",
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
  logo: "https://chalkup.online/chalkup-logo.png",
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
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-PHNWV8BQ"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="Google Tag Manager"
          />
        </noscript>
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-PHNWV8BQ');`}
        </Script>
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
