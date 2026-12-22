import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ChooseSide } from "@/components/choose-side";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "FAQ | HireOrbit" };

const QUESTIONS: [string, [string, ReactNode][]][] = [
  ["Staying safe", [
    ["A recruiter asked me for money. What should I do?", "Do not pay. Recruiters here may not ask for a fee, a deposit or bank details. Report them from your Candidate page. A report about money suspends the recruiter at once, until a reviewer looks into it."],
    ["How are recruiters checked?", "They sign in with LinkedIn or their company email, and give the company website and a registration number or company page. A person compares all of it before they can see any real candidate."],
    ["Who can see my phone number and email?", "Nobody, until an approved recruiter with a posted job opens them, and only if you chose to share them. A recruiter can open up to 30 new people a day, and you see which company opened yours."],
  ]],
  ["For candidates", [
    ["Is it only for software testing?", "No. HireOrbit also reads skills in development, data analytics, design, sales, marketing, finance, HR and customer support."],
    ["Which cities does it cover?", "All of India. Pick your city when you make your profile. If your town is not in the list, choose the nearest city, and tick the box if you are willing to move for work."],
    ["Does it cost anything?", "No. HireOrbit is free for candidates."],
    ["I am a fresher. Can I join?", "Yes. Freshers have their own list, where projects and internships count more than years of work."],
    ["Do you keep my resume?", "No. It is read in your browser to fill in your profile, and the file is not uploaded. We keep only the profile you check and save."],
    ["Can I hide or delete my profile?", "Yes. You can pause, replace or delete it at any time from the Candidate page."],
  ]],
  ["For recruiters", [
    ["What does it cost?", "There is nothing to pay today."],
    ["Can I try it before I am approved?", "Yes. The Recruiter page has a demo with invented people that needs no sign in."],
    ["How is the score worked out?", <>From skills, experience, similar work and practical points such as city and notice period. <Link href="/how-it-works">See how the points are shared</Link>. Treat it as a starting point, and always read the profile yourself.</>],
    ["Can I use resumes I already have?", "Yes. Add them on the Recruiter page and they are ranked next to everyone else. They are read in your browser and are not saved."],
    ["Can one account be both a recruiter and a candidate?", "No. Use a different email address for each side."],
  ]],
];

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page">
        <h1>Questions people ask</h1>
        <p className="lead">Press a question to open it. If yours is missing, write to <a href="mailto:umangraj879@gmail.com">umangraj879@gmail.com</a>.</p>
        {QUESTIONS.map(([group, items]) => (
          <section key={group} className="faq">
            <h2>{group}</h2>
            {items.map(([question, answer]) => (
              <details key={question} name="faq"><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </section>
        ))}
        <ChooseSide title="Got your answer?" />
      </main>
    </>
  );
}
