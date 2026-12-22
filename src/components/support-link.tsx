"use client";

import type { MouseEvent, ReactNode } from "react";
import { gmailLink, mailLink } from "@/lib/accounts/contact-links";
import { SUPPORT_EMAIL } from "@/lib/pages";

/** Opens the mail app on phones. On computers it opens Gmail, because many have no mail app set up. */
export function SupportLink({ className, question, children }: { className?: string; question?: string; children: ReactNode }) {
  const email = { to: SUPPORT_EMAIL, subject: "HireOrbit support", body: question ? `My question: ${question}\n\nMore details: ` : "" };

  function open(event: MouseEvent) {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    event.preventDefault();
    window.open(gmailLink(email), "_blank", "noopener");
  }

  return <a className={className} href={mailLink(email)} onClick={open}>{children}</a>;
}
