import type { Viewport } from "next";
import {
  Anek_Bangla, Anek_Devanagari, Anek_Gujarati, Anek_Gurmukhi, Anek_Kannada,
  Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu, Urbanist,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Urbanist is a free font close to Gilroy. Anek covers the Indian scripts, and a phone downloads only the ones it shows.
const latin = Urbanist({ subsets: ["latin"], variable: "--latin" });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--devanagari", preload: false, adjustFontFallback: false });
const bangla = Anek_Bangla({ subsets: ["bengali"], variable: "--bangla", preload: false, adjustFontFallback: false });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], variable: "--gujarati", preload: false, adjustFontFallback: false });
const gurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], variable: "--gurmukhi", preload: false, adjustFontFallback: false });
const kannada = Anek_Kannada({ subsets: ["kannada"], variable: "--kannada", preload: false, adjustFontFallback: false });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], variable: "--malayalam", preload: false, adjustFontFallback: false });
const odia = Anek_Odia({ subsets: ["oriya"], variable: "--odia", preload: false, adjustFontFallback: false });
const tamil = Anek_Tamil({ subsets: ["tamil"], variable: "--tamil", preload: false, adjustFontFallback: false });
const telugu = Anek_Telugu({ subsets: ["telugu"], variable: "--telugu", preload: false, adjustFontFallback: false });
const fonts = [latin, devanagari, bangla, gujarati, gurmukhi, kannada, malayalam, odia, tamil, telugu];

export const metadata = { title: "Kareeb", description: "Remember what matters to your people." };
export const viewport: Viewport = { themeColor: "#f7b21a" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts.map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}
