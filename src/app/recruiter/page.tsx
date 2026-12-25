import type { Metadata } from "next";
import { RecruiterSide } from "@/components/recruiter-side";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Recruiter | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader canSwitch />
      <div className="for-recruiters"><RecruiterSide /></div>
    </>
  );
}
