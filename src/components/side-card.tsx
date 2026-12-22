"use client";

import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";

/** A home page choice that leans towards the mouse and lights up under it. */
export function SideCard({ href, className, children }: { href: string; className: string; children: ReactNode }) {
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
  return <Link href={href} className={`side ${className}`} onPointerMove={follow} onPointerLeave={rest}>{children}</Link>;
}
