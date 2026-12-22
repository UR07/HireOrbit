"use client";

import Link from "next/link";
import { SIDES } from "@/lib/accounts/side";
import { useAccounts } from "./account-store";
import { SideNote } from "./side-lock";

export function ChooseSide({ title }: { title: string }) {
  const { side } = useAccounts();
  return (
    <section className="choose">
      <h2>{side ? "Carry on where you left off" : title}</h2>
      <div className="form-actions">
        {side ? <Link href={SIDES[side].href} className="primary">Go to the {SIDES[side].name} page</Link> : (
          <>
            <Link href="/recruiter" className="primary">I am hiring</Link>
            <Link href="/candidate" className="secondary">I am looking for a job</Link>
          </>
        )}
      </div>
      <SideNote />
    </section>
  );
}
