import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="blank">
        <h1>This page is not here</h1>
        <p className="lead">The address may be old or have a small mistake in it.</p>
        <p className="form-actions"><Link href="/" className="primary">Go to the home page</Link><Link href="/support" className="secondary">Get help</Link></p>
      </main>
    </>
  );
}
