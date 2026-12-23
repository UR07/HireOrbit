"use client";

import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { SIDES, type Side } from "@/lib/accounts/side";
import { BLUE, CORAL, Light } from "./light";

/** A home page choice. Its light leans towards the mouse. */
export function SideCard({ side, children }: { side: Side; children: ReactNode }) {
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
  return (
    <Link href={SIDES[side].href} className={`side side-${side}`} onPointerMove={follow} onPointerLeave={rest}>
      <Light {...(side === "recruiter" ? BLUE : CORAL)} />
      {children}
    </Link>
  );
}
