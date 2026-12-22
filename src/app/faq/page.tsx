import type { Metadata } from "next";
import Link from "next/link";
import { ChooseSide } from "@/components/choose-side";
import { SiteHeader } from "@/components/site-header";
import { HELP } from "@/lib/help";

export const metadata: Metadata = { title: "FAQ | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page">
        <h1>Questions people ask</h1>
        <p className="lead">Press a question to open it. If yours is missing, <Link href="/support">ask support</Link>.</p>
        {HELP.map(({ group, items }) => (
          <section key={group} className="faq">
            <h2>{group}</h2>
            {items.map(({ question, answer, link }) => (
              <details key={question} name="faq"><summary>{question}</summary><p>{answer}{link && <> <Link href={link.href}>{link.name}</Link>.</>}</p></details>
            ))}
          </section>
        ))}
        <ChooseSide title="Got your answer?" />
      </main>
    </>
  );
}
