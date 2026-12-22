import type { Metadata } from "next";
import { GoogleReturn } from "@/components/google-return";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Signing in | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <GoogleReturn />
    </>
  );
}
