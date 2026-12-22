import type { Metadata } from "next";
import { ChooseSide } from "@/components/choose-side";
import { SiteHeader } from "@/components/site-header";
import { SupportLink } from "@/components/support-link";

export const metadata: Metadata = { title: "About | HireOrbit" };

const LINKS = [
  ["Portfolio", "https://uraj07-portfolio.vercel.app/"],
  ["LinkedIn", "https://www.linkedin.com/in/umang-raj-bb90a2124"],
  ["GitHub", "https://github.com/UR07"],
];

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page policy">
        <h1>Hiring should start with proof</h1>
        <p className="lead">HireOrbit reads what a job asks for, reads what people have really done, and brings the two together.</p>

        <h2>What we care about</h2>
        <ul>
          <li><strong>Reasons, not only scores.</strong> Recruiters see the lines in a profile that earned each point.</li>
          <li><strong>Safety for candidates.</strong> A person checks every recruiter, and nobody here may ask for money.</li>
          <li><strong>Consent.</strong> Candidates add themselves and choose what to share. We do not copy profiles from other websites.</li>
        </ul>

        <h2>Open to all of India</h2>
        <p>HireOrbit started in Bengaluru and is open to everyone in India. Recruiters can hire for tech and non tech jobs in any city, or for remote work, and candidates can join from anywhere in the country.</p>

        <section className="shared maker">
          <h2>Who builds it</h2>
          <p><strong>Umang Raj</strong> is a Quality Engineer (SDET) and the developer of HireOrbit.</p>
          <p className="contact">
            {LINKS.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noreferrer">{name}</a>)}
            <SupportLink>Email</SupportLink>
          </p>
        </section>
        <ChooseSide title="Which side are you on?" />
      </main>
    </>
  );
}
