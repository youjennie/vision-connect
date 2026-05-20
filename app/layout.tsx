import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const sans = Inter({
  variable: "--font-sans-src",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const title = localFont({
  src: [
    { path: "./fonts/OK_Mallang_Font/ttf/Ok Mallang W.ttf", weight: "400", style: "normal" },
    { path: "./fonts/OK_Mallang_Font/ttf/Ok Mallang B.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-title-src",
  display: "swap",
});

const hand = localFont({
  src: "./fonts/garam-yeonkkot.ttf",
  variable: "--font-hand-src",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vision Connect — Atelier",
  description: "A private, luxury planning desk for clients and event professionals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${sans.variable} ${title.variable} ${hand.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
