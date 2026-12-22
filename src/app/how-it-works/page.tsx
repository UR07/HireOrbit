import type { Metadata } from "next";
import { ChooseSide } from "@/components/choose-side";
import { SiteHeader } from "@/components/site-header";
import { Walkthrough } from "@/components/walkthrough";

export const metadata: Metadata = { title: "How it works | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page">
        <h1>From a job post to the right person</h1>
        <p className="lead">Pick your side to see each step.</p>
        <Walkthrough />
        <ChooseSide title="Ready to try it?" />
      </main>
    </>
  );
}
