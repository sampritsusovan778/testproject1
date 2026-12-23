import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PortalHeader } from "@/components/PortalHeader";
import { PortalFooter } from "@/components/PortalFooter";
import { getSessionUser } from "@/lib/auth";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VidyaSathi — Capacity Connect | MoES & IMD",
  description:
    "Institutional capacity-building, competency assessment, and QR credential verification portal for the Ministry of Earth Sciences (MoES) and India Meteorological Department (IMD). SIH PS 26075.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, user] = await Promise.all([getServerLocale(), getSessionUser()]);

  return (
    <html lang={locale} className={`${inter.variable} ${devanagari.variable}`}>
      <body className="min-h-screen flex flex-col antialiased bg-[#f8fafc] text-[#0c2d57]">
        <LanguageProvider initialLocale={locale}>
          <PortalHeader user={user} />
          {children}
          <PortalFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
