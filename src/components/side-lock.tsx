"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { SIDES, type Side } from "@/lib/accounts/side";
import { useAccounts } from "./account-store";

/** Keeps a signed in person on their own side. Any link to the other side opens their own page instead. */
export function SideLock({ side, children }: { side: Side; children: ReactNode }) {
  const { ready, account, side: own, keepSide } = useAccounts();
  const router = useRouter();
  // Someone who signed in before sides were remembered belongs to the first one they open.
  const unclaimed = ready && account !== undefined && own === undefined;
  const elsewhere = ready && own && own !== side ? SIDES[own].href : undefined;
  useEffect(() => { if (unclaimed) keepSide(side); }, [unclaimed, side, keepSide]);
  useEffect(() => { if (elsewhere) router.replace(elsewhere); }, [elsewhere, router]);
  return elsewhere ? <main className="form-page" aria-busy="true" /> : children;
}

/** The home page asks which side someone is on, so a signed in person goes straight to their own page. */
export function HomeGate({ children }: { children: ReactNode }) {
  const { ready, side } = useAccounts();
  const router = useRouter();
  useEffect(() => {
    if (side) router.replace(SIDES[side].href);
    else if (ready) delete document.documentElement.dataset.returning;
  }, [ready, side, router]);
  return side ? <main className="form-page" aria-busy="true" /> : children;
}

/** A link to one side, left out for people who are signed in on the other. */
export function SideLink({ side, className, children }: { side: Side; className: string; children: ReactNode }) {
  const { side: own } = useAccounts();
  return own && own !== side ? null : <Link href={SIDES[side].href} className={className}>{children}</Link>;
}
