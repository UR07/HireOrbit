import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SupportLink } from "@/components/support-link";
import { SUPPORT_EMAIL } from "@/lib/pages";

export const metadata: Metadata = { title: "Privacy | HireOrbit" };

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="form-page policy">
        <h1>Privacy policy</h1>
        <p className="lead">HireOrbit introduces candidates to recruiters. This page says what we keep, who sees it and how to remove it.</p>
        <p className="hint">Last updated 1 January 2027. HireOrbit is new and still being tested.</p>

        <h2>Signing in</h2>
        <p>You sign in with an email code, Google or LinkedIn. From Google we receive your name, email address and profile picture, and for a company account its domain. We use them only to sign you in and to check that a recruiter works for the company they name. From LinkedIn we receive your name, email address and profile picture, and our reviewers use the name and picture to check recruiters. We cannot read your Gmail, contacts, files or LinkedIn messages.</p>

        <h2>If you are a candidate</h2>
        <ul>
          <li>Your resume is read in your browser. The file itself is not uploaded or kept.</li>
          <li>We keep the profile you check and save: name, email, phone and LinkedIn if you add them, location, experience, projects, skills, education, notice period and expected salary.</li>
          <li>If you say when you could start, approved recruiters see the date beside your name, with your last working day and whether your notice can be bought out or shortened, if you add them. Before you sign in, it stays in your browser.</li>
          <li>If you say how you like to work, with a place and three words, we keep them with your profile and approved recruiters see them. They are never part of a score.</li>
          <li>Approved recruiters who have posted a job can see your name and work profile. They can open only the contact details you chose to share.</li>
          <li>We record which recruiter opened your contact details, for which job and when, and show that to you. We also email you when it happens. You can turn these emails off on the Candidate page.</li>
          <li>If you press “I am interested” on a job, we keep which job and when, and the company that posted it sees this beside your profile. You can take it back at any time, which deletes it.</li>
          <li>If you report a recruiter, our reviewers see your reason and note.</li>
        </ul>

        <h2>If you are a recruiter</h2>
        <ul>
          <li>We keep your name, job title, work email, LinkedIn profile link, company, website, the company proof you give and the jobs you post.</li>
          <li>Our reviewers use these to decide whether to approve you. We email you their decision, and at most once a day when candidates are interested in your jobs.</li>
          <li>Once you are approved, each job you post is public for up to 60 days or until you close it, with your company name and website. Your own name is not shown, and we hide phone numbers and email addresses in the text. Search engines can list these pages.</li>
          <li>Candidates whose contact details you open can see your name, company, website and the job title.</li>
          <li>Resumes you add for matching are read in your browser and are not saved by HireOrbit.</li>
        </ul>

        <h2>How AI is used</h2>
        <ul>
          <li>An AI model compares the work in a profile with the work in a job. It runs inside the recruiter&apos;s browser, so profiles and resumes are not sent to an AI company or used to train AI.</li>
          <li>It reads job titles, work, projects and skills. It is not given your name, contact details, employers, college, location, photo or how you like to work.</li>
          <li>It changes the order in which people are suggested. It does not reject anyone, and the recruiter decides whom to contact.</li>
        </ul>

        <h2>Who else handles the data</h2>
        <p>Supabase stores accounts and profiles in Mumbai, India, and handles sign in. Vercel hosts the website. Resend delivers our emails, so it receives your email address and the text of each email. Supabase and Vercel keep technical records, such as IP addresses, to run and protect their services, and Resend keeps a record of the emails it sends. We do not sell your data, show advertising or use tracking cookies. Your browser keeps you signed in, and remembers whether you came as a recruiter or a candidate and a job you wanted to answer, until you sign out.</p>

        <h2>Changing or deleting your data</h2>
        <p>Candidates can replace, pause or delete their profile at any time from the Candidate page. Deleting removes the profile, the login, the jobs you answered and the record of who opened it. A report you made about a recruiter stays, without your profile attached, because it helps protect others.</p>
        <p>We keep other data while the account exists. A recruiter who has your contact details may still have their own copy, so ask them to delete it too.</p>

        <h2>Contact</h2>
        <p>For any question about your data, or to close a recruiter account, write to <SupportLink>{SUPPORT_EMAIL}</SupportLink>.</p>
      </main>
    </>
  );
}
