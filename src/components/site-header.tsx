import Link from "next/link";
import { SiteMenu } from "./site-menu";

export function SiteHeader({ side }: { side?: "Recruiter" | "Candidate" | "Reviewer" }) {
  return (
    <header className="top">
      <Link href="/" className="brand"><img src="/logo-on-dark.svg" alt="" width={40} height={40} />HireOrbit</Link>
      {side && <span>{side}</span>}
      <SiteMenu canSwitch={Boolean(side)} />
    </header>
  );
}
