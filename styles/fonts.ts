import {
  Montserrat,
  Montserrat_Alternates,
  Geist,
  Geist_Mono,
} from "next/font/google";

// Single shared instance of every `next/font` family used across the app.
// `next/font` de-dupes by call site, so the 9 module-scope Montserrat loads
// scattered across login/home/prelaunch components collapse to one load
// here; consumers import the exported instance instead of calling
// `Montserrat(...)` themselves (see font.md "Using a font definitions file").
//
// Weight ["400","700"]: 400 is needed by the awards-section caption text,
// 700 covers every other Montserrat usage (all rendered via `font-bold`).
export const montserrat = Montserrat({
  weight: ["400", "700"],
  subsets: ["latin", "vietnamese"],
});

export const montserratAlternates = Montserrat_Alternates({
  weight: "700",
  subsets: ["latin", "vietnamese"],
});

// Matches app/layout.tsx's existing root Geist configuration exactly.
export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
