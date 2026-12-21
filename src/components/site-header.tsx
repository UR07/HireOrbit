import Link from "next/link";

export function SiteHeader({ side }: { side?: "Recruiter" | "Candidate" }) {
  return (
    <header className="top">
      <Link href="/" className="brand">HireOrbit</Link>
      {side && <span>{side}</span>}
      {side && <Link href="/" className="switch">Switch side</Link>}
      <p>Preview. Sample people are invented, and what you enter stays in this browser tab.</p>
    </header>
  );
}
