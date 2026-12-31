"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { canWait, factLine, openJobs, type PublicJob } from "@/lib/jobs";
import { inTime, type Start } from "@/lib/start-date";

const SHOWN = 4;
const SAID = { true: "Can wait", maybe: "If you leave sooner", undefined: "Date not given", false: "Needs you sooner" };

/** The open jobs, those that can wait for someone first. */
export function WaitingJobs({ person }: { person: Start }) {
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
    return days === undefined ? undefined : inTime(person, days);
  };
  const order = (job: PublicJob) => ({ true: 0, maybe: 1, undefined: 2, false: 3 })[String(waits(job)) as "true"];
  const [count, sooner] = [true, "maybe"].map((answer) => jobs.filter((job) => waits(job) === answer).length);
  return (
    <section className="waiting">
      <h2>{person.noticeDays === undefined ? "Open jobs" : count === 0 ? (sooner ? `${sooner} open ${sooner === 1 ? "job fits" : "jobs fit"} if you leave sooner` : "No open job says it can wait that long") : `${count} open ${count === 1 ? "job" : "jobs"} can wait for you`}</h2>
      <ul>
        {[...jobs].sort((a, b) => order(a) - order(b)).slice(0, SHOWN).map((job) => (
          <li key={job.id} data-waits={waits(job)}>
            <p><strong><Link href={`/jobs/${job.id}`}>{job.title}</Link></strong><span>{SAID[String(waits(job)) as keyof typeof SAID]}</span></p>
            <p>{[job.company, factLine(job)].filter(Boolean).join(" · ")}</p>
          </li>
        ))}
      </ul>
      {jobs.length > SHOWN && <p><Link href="/jobs">See all {jobs.length} open jobs</Link></p>}
    </section>
  );
}
