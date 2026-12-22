"use client";

import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { SIDES, type Side } from "@/lib/accounts/side";
import { useAccounts } from "./account-store";

/** A home page choice that leans towards the mouse and lights up under it. It closes when the person is signed in on the other side. */
export function SideCard({ side, children }: { side: Side; children: ReactNode }) {
  const { side: own } = useAccounts();
  function follow(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", String((event.clientX - box.left) / box.width));
    event.currentTarget.style.setProperty("--y", String((event.clientY - box.top) / box.height));
  }
  function rest(event: PointerEvent<HTMLAnchorElement>) {
    event.currentTarget.style.removeProperty("--x");
    event.currentTarget.style.removeProperty("--y");
  }
  if (own && own !== side) {
    return <div className={`side side-${side} side-closed`} aria-disabled="true" title={`Sign out to use the ${SIDES[side].name} side`}>{children}</div>;
  }
  return <Link href={SIDES[side].href} className={`side side-${side}`} onPointerMove={follow} onPointerLeave={rest}>{children}</Link>;
}
