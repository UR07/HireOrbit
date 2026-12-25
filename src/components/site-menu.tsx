"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES } from "@/lib/pages";
import { useAccounts } from "./account-store";
import { SignOut } from "./sign-out";

/** A row of links on wide screens. On phones the same list opens from a button. */
export function SiteMenu({ canSwitch }: { canSwitch: boolean }) {
  const path = usePathname();
  const { account } = useAccounts();
  return (
    <>
      <button type="button" className="menu-button" popoverTarget="site-menu">Menu</button>
      <nav id="site-menu" className="menu" popover="auto" aria-label="Main">
        {PAGES.map(({ href, name }) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>)}
        {account ? <SignOut /> : canSwitch && <Link href="/" className="switch">Switch side</Link>}
      </nav>
    </>
  );
}
