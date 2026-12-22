import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { AccountProvider } from "@/components/account-store";
import { HelpChat } from "@/components/help-chat";
import { PAGES } from "@/lib/pages";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: "HireOrbit",
  description: "Verified recruiters post a job and reach the people who fit it.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0d0a1f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable} suppressHydrationWarning>
      <body>
        <AccountProvider>{children}</AccountProvider>
        <footer className="foot">
          <nav aria-label="Footer">{PAGES.map(({ href, name }) => <Link key={href} href={href}>{name}</Link>)}</nav>
          <small>© 2026 HireOrbit · operated by Umang Raj Tiwary</small>
        </footer>
        <HelpChat />
      </body>
    </html>
  );
}
