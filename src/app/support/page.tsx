import type { Metadata } from "next";
import Link from "next/link";
import { SideLink } from "@/components/side-lock";
import { SiteHeader } from "@/components/site-header";
import { SupportLink } from "@/components/support-link";
import { SUPPORT_EMAIL } from "@/lib/pages";

export const metadata: Metadata = { title: "Support | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page">
        <h1>How can we help?</h1>
        <p className="lead">Get an answer now, or contact our support.</p>
        <div className="help-ways">
          <section>
            <h2>Ask the help chat</h2>
            <p>Quick answers about profiles, jobs, sign in and safety.</p>
            <button type="button" className="primary" popoverTarget="help-chat">Open the chat</button>
          </section>
          <section>
            <h2>Email support</h2>
            <p>Tell us what you were doing and what went wrong. Never send passwords or bank details.</p>
            <SupportLink className="secondary">{SUPPORT_EMAIL}</SupportLink>
          </section>
          <section>
            <h2>Report a recruiter</h2>
            <p>Asked for money? Do not pay. Report them from your Candidate page, next to the company that opened your details.</p>
            <SideLink side="candidate" className="secondary">Go to the Candidate page</SideLink>
          </section>
          <section>
            <h2>Read the FAQ</h2>
            <p>Every common question, in one place.</p>
            <Link className="secondary" href="/faq">Open the FAQ</Link>
          </section>
        </div>
      </main>
    </>
  );
}
