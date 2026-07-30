import type { Metadata } from "next";
import { geistSans, geistMono } from "@/styles/fonts";
import { getLocale } from "@/utils/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sun* Annual Awards 2025",
  description: "SAA 2025 — Root Further.",
};

// Async so `lang` can follow the active locale. Most of the site's copy is
// Vietnamese by default, and a hardcoded `lang="en"` made screen readers voice
// Vietnamese prose with English phonemes (WCAG 3.1.1). `getLocale()` reads the
// NEXT_LOCALE cookie, which every page already does, so this adds no new
// dynamic dependency the routes did not have.
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
