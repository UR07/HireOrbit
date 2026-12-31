import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { InterestButton } from "@/components/interest-button";
import { SiteHeader } from "@/components/site-header";
import { SupportLink } from "@/components/support-link";
import { blocksOf, factLine, formatDay, jobPosting, openJob, sayWait } from "@/lib/jobs";

type Props = { params: Promise<{ id: string }> };

/** The title and the page ask for the same job, so one visit loads it once. */
const load = cache(openJob);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await load((await params).id);
  if (!job) return { title: "Job closed | HireOrbit" };
  const title = `${job.title} at ${job.company} | HireOrbit`;
  const description = [factLine(job), "Company checked by HireOrbit. Never pay for a job."].filter(Boolean).join(". ");
  return { title, description, alternates: { canonical: `/jobs/${job.id}` }, robots: { index: true, follow: true }, openGraph: { title, description, siteName: "HireOrbit", type: "website" } };
}

export default async function Page({ params }: Props) {
  const job = await load((await params).id);
  if (!job) notFound();
  const facts = factLine(job);
  const posting = jobPosting(job);
  return (
    <>
      <SiteHeader canSwitch />
      <main className="form-page job-page">
        {/* A "<" in a job must not be able to end the script. */}
        {posting && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(posting).replaceAll("<", "\\u003c") }} />}
        <p><Link href="/jobs">All open jobs</Link></p>
        <h1>{job.title}</h1>
        <p className="lead"><strong>{job.company}</strong>{job.forClient && ", hiring for a client"}</p>
        {facts && <p className="job-facts">{facts}</p>}
        {sayWait(job) && <p className="tag">{sayWait(job)}</p>}
        <InterestButton job={{ id: job.id, title: job.title, company: job.company }} />
        <section className="shared job-text">
          <h2>About the job</h2>
          {blocksOf(job).map((block, index) => "heading" in block ? <h3 key={index}>{block.heading}</h3> : block.lines.length > 1 && index > 0 ? <ul key={index}>{block.lines.map((line, at) => <li key={at}>{line}</li>)}</ul> : <div key={index}>{block.lines.map((line, at) => <p key={at}>{line}</p>)}</div>)}
        </section>
        <section className="shared">
          <h2>About the company</h2>
          <p>{job.company}, <a href={`https://${job.website}`} target="_blank" rel="noopener nofollow">{job.website}</a>. A HireOrbit reviewer checked this company before its jobs appeared here.</p>
          <p className="hint">Posted {formatDay(job.postedAt)}. Open until {formatDay(job.openUntil)} at the latest.</p>
        </section>
        <p className="safety"><strong>Never pay for a job.</strong> A real recruiter will not ask you for a fee, a deposit, an OTP or bank details. <SupportLink question={`I want to report this job: ${job.title} at ${job.company}, hireorbit.space/jobs/${job.id}`}>Report this job</SupportLink></p>
      </main>
    </>
  );
}
