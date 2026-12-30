import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader canSwitch />
      <main className="form-page for-candidates">
        <h1>This job is not open</h1>
        <p className="lead">The company closed it, or the address has a small mistake in it.</p>
        <p className="form-actions spaced"><Link href="/jobs" className="primary">See open jobs</Link></p>
      </main>
    </>
  );
}
