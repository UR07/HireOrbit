"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SIDES } from "@/lib/accounts/side";
import { useAccounts } from "./account-store";

/** The logo opens a signed in person's own page, and the home page for everyone else. */
export function Brand() {
  const path = usePathname();
  const { side } = useAccounts();
  const href = side ? SIDES[side].href : "/";
  const logo = <><img src="/logo-on-dark.svg" alt="" width={40} height={40} />HireOrbit</>;
  // On their own page a plain link loads it again, which closes a half open form and shows the profile.
  return path === href ? <a href={href} className="brand">{logo}</a> : <Link href={href} className="brand">{logo}</Link>;
}
