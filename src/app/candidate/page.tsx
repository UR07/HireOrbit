import type { Metadata } from "next";
import { CandidateSide } from "@/components/candidate-side";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Candidate | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader canSwitch />
      <div className="for-candidates"><CandidateSide /></div>
    </>
  );
}
