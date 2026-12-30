"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { callAccount } from "@/lib/accounts/client";
import { keepWantedJob, wantedJob } from "@/lib/accounts/wanted-job";
import { formatDay } from "@/lib/jobs";
import { useAction } from "./account-store";
import { loadInterests, type Interest } from "./interest-button";

/** The jobs a candidate answered. It first asks about the one they came from, if they signed up to answer it. */
export function MyInterests({ paused }: { paused: boolean }) {
  const { busy, problem, run } = useAction();
  const [interests, setInterests] = useState<Interest[]>();
  const [wanted, setWanted] = useState(wantedJob);
  const load = async () => setInterests(await loadInterests());

  useEffect(() => {
    void run(load);
    // Load once when the profile opens.
  }, []);

  function forget() {
    keepWantedJob(undefined);
    setWanted(undefined);
  }

  const asking = wanted && interests && !interests.some(({ job }) => job === wanted.id);
  return (
    <section className="shared">
      <h2>Jobs you are interested in</h2>
      {asking && (
        <div className="wanted">
          <p>You were looking at <strong>{wanted.title}</strong> at {wanted.company}.{paused && " Turn your profile on to answer it."}</p>
          <div className="form-actions">
            {!paused && <button type="button" className="primary" disabled={busy} onClick={() => run(async () => { await callAccount("show_interest", { job: wanted.id }); forget(); await load(); })}>Tell them I am interested</button>}
            <button type="button" className="text-button" disabled={busy} onClick={forget}>Not now</button>
          </div>
        </div>
      )}
      {interests?.length === 0 && !asking && <p className="hint">None yet. Open a job and press “I am interested”.</p>}
      <ul className="opens">
        {interests?.map(({ job, title, company, at, open }) => (
          <li key={job}>
            <p><strong>{open ? <Link href={`/jobs/${job}`}>{title}</Link> : title}</strong></p>
            <p>{company}, {open ? `you answered on ${formatDay(at)}` : "this job is closed"}</p>
            <button type="button" className="text-button" disabled={busy} aria-label={`${open ? "Take back" : "Remove"} ${title}`} onClick={() => run(async () => { await callAccount("take_back_interest", { job }); await load(); })}>{open ? "Take it back" : "Remove"}</button>
          </li>
        ))}
      </ul>
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <p className="form-actions spaced"><Link href="/jobs" className="secondary">See open jobs</Link></p>
    </section>
  );
}
