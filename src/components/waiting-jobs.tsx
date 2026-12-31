"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { canWait, factLine, openJobs, type PublicJob } from "@/lib/jobs";

const SHOWN = 4;

/** The open jobs, those that can wait for someone first. */
export function WaitingJobs({ notice }: { notice?: number }) {
  const [jobs, setJobs] = useState<PublicJob[] | "failed">();

  useEffect(() => {
    let current = true;
    openJobs().then((loaded) => { if (current) setJobs(loaded); }, () => { if (current) setJobs("failed"); });
    return () => { current = false; };
  }, []);

  if (!jobs) return <section className="waiting" aria-busy="true"><h2>Open jobs</h2></section>;
  if (jobs === "failed") return <section className="waiting"><h2>Open jobs</h2><p className="hint">The jobs did not load. <Link href="/jobs">Try the Jobs page</Link></p></section>;
  if (jobs.length === 0) return <section className="waiting"><h2>No open jobs right now</h2><p>When a company posts a job that fits, it can find your profile and your date.</p></section>;

  const waits = (job: PublicJob) => {
    const days = canWait(job);
    return notice === undefined || days === undefined ? undefined : days >= notice;
  };
  const order = (job: PublicJob) => ({ true: 0, undefined: 1, false: 2 })[String(waits(job)) as "true"];
  const count = jobs.filter(waits).length;
  return (
    <section className="waiting">
      <h2>{notice === undefined ? "Open jobs" : count === 0 ? "No open job says it can wait that long" : `${count} open ${count === 1 ? "job" : "jobs"} can wait for you`}</h2>
      <ul>
        {[...jobs].sort((a, b) => order(a) - order(b)).slice(0, SHOWN).map((job) => (
          <li key={job.id} data-waits={waits(job)}>
            <p><strong><Link href={`/jobs/${job.id}`}>{job.title}</Link></strong><span>{waits(job) === undefined ? "Date not given" : waits(job) ? "Can wait" : "Needs you sooner"}</span></p>
            <p>{[job.company, factLine(job)].filter(Boolean).join(" · ")}</p>
          </li>
        ))}
      </ul>
      {jobs.length > SHOWN && <p><Link href="/jobs">See all {jobs.length} open jobs</Link></p>}
    </section>
  );
}
