import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: "Candidate matching prototype",
  description: "Paste a job description and get a ranked shortlist with the reasons behind each match.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#17324d" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
