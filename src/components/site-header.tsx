import Link from "next/link";

export function SiteHeader({ side }: { side?: "Recruiter" | "Candidate" | "Reviewer" }) {
  return (
    <header className="top">
      <Link href="/" className="brand">HireOrbit</Link>
      {side && <span>{side}</span>}
      {side && <Link href="/" className="switch">Switch side</Link>}
      <p>Private trial</p>
    </header>
  );
}
