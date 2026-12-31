import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { factLine, formatDay, openJobs, sayWait, searchJobs } from "@/lib/jobs";

export const metadata: Metadata = {
  title: "Open jobs | HireOrbit",
  description: "Open jobs across India from companies that a person has checked. No fees, ever.",
  alternates: { canonical: "/jobs" },
  robots: { index: true, follow: true },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 100).trim() : "";
  const all = await openJobs();
  const jobs = searchJobs(all, query);
  return (
    <>
      <SiteHeader canSwitch />
      <main className="form-page">
        <h1>Open jobs</h1>
        <p className="lead">Every company here was checked by a person. Nobody may ask you for a fee.</p>
        {all.length > 0 && (
          <form className="job-search" role="search" action="/jobs">
            <label className="field-label" htmlFor="job-search">Job, skill, company or city</label>
            <div><input id="job-search" type="search" name="q" defaultValue={query} maxLength={100} /><button type="submit" className="primary">Search</button></div>
          </form>
        )}
        {jobs.length > 0 ? (
          <>
            {query && <p className="hint spaced" role="status">{jobs.length} {jobs.length === 1 ? "job" : "jobs"} for “{query}”. <Link href="/jobs">Show all jobs</Link></p>}
            <ul className="job-list">
              {jobs.map((job) => (
                <li key={job.id}>
                  <h2><Link href={`/jobs/${job.id}`}>{job.title}</Link></h2>
                  <p>{job.company}{job.forClient && ", for a client"}</p>
                  <p className="facts">{[factLine(job), `Posted ${formatDay(job.postedAt)}`].filter(Boolean).join(" · ")}</p>
                  {sayWait(job) && <p className="tag">{sayWait(job)}</p>}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <section className="shared">
            <h2>{query ? `No open job mentions “${query}”` : "No open jobs right now"}</h2>
            <p>{query ? "Try fewer or different words." : "Add your profile now. When a company posts a job that fits, it can find you and contact you."}</p>
            <p className="form-actions spaced"><Link href={query ? "/jobs" : "/candidate"} className="primary">{query ? "Show all jobs" : "Go to my profile"}</Link></p>
          </section>
        )}
      </main>
    </>
  );
}
