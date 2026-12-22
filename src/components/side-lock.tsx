"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { otherSide, SIDES, type Side } from "@/lib/accounts/side";
import { useAccounts } from "./account-store";

/** Keeps a signed in person on their own side. Nothing of the other side is drawn, whichever link they used. */
export function SideLock({ side, children }: { side: Side; children: ReactNode }) {
  const { ready, account, side: own, keepSide, signOut } = useAccounts();
  // Someone who signed in before sides were remembered belongs to the first one they open.
  const unclaimed = ready && account !== undefined && own === undefined;
  useEffect(() => { if (unclaimed) keepSide(side); }, [unclaimed, side, keepSide]);

  if (!ready || !own || own === side) return children;
  const mine = SIDES[own];
  return (
    <main className="form-page">
      <h1>The {SIDES[side].name} side is closed</h1>
      <p className="lead">You are signed in as a {mine.name.toLowerCase()} with {account?.email}, so you cannot use the {SIDES[side].name} side on this device. Sign out first, then use a different email address.</p>
      <p className="form-actions spaced">
        <Link href={mine.href} className="primary">Back to the {mine.name} page</Link>
        <button type="button" className="secondary" onClick={signOut}>Sign out</button>
      </p>
    </main>
  );
}

/** One line for pages that offer both sides, so a closed choice explains itself without a mouse. */
export function SideNote() {
  const { side, signOut } = useAccounts();
  if (!side) return null;
  return (
    <p className="side-note" role="status">
      You are signed in as a {side}, so the {SIDES[otherSide(side)].name} side is closed. <button type="button" className="text-button" onClick={signOut}>Sign out</button>
    </p>
  );
}
