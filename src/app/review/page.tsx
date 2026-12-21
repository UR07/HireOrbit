import type { Metadata } from "next";
import { ReviewDesk } from "@/components/review-desk";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Review | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader side="Reviewer" />
      <ReviewDesk />
    </>
  );
}
