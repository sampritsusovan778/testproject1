import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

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
  const locale = await getServerLocale();

  return (
    <html lang={locale} className={`${inter.variable} ${devanagari.variable}`}>
      <body className="min-h-screen flex flex-col antialiased bg-[#f4f7fa] text-[#0b2545]">
        {children}
      </body>
    </html>
  );
}
