"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { callAccount } from "@/lib/accounts/client";
import { keepWantedJob, type WantedJob } from "@/lib/accounts/wanted-job";
import { useAccounts, useAction } from "./account-store";

export type Interest = { job: string; title: string; company: string; at: string; open: boolean };

export const loadInterests = () => callAccount<Interest[]>("my_interests");

export function InterestButton({ job }: { job: WantedJob }) {
  const { account, side } = useAccounts();
  if (side === "recruiter") return <p className="notice">You are signed in as a recruiter. Candidates see an “I am interested” button here.</p>;
  if (account?.candidate) return <Answer job={job} paused={account.candidate.paused} />;
  return (
    <div className="answer">
      {/* A full page load, because the candidate page reads which step to open from the address. */}
      <a href="/candidate#facts" className="primary" onClick={() => keepWantedJob(job)}>I am interested</a>
      <p className="hint">You sign in and add your resume once. After that, one press answers a job.</p>
    </div>
  );
}

function Answer({ job, paused }: { job: WantedJob; paused: boolean }) {
  const { busy, problem, run } = useAction();
  /** Undefined until we know whether they already answered. */
  const [interested, setInterested] = useState<boolean>();

  useEffect(() => {
    void run(async () => setInterested((await loadInterests()).some((one) => one.job === job.id)));
    // `run` only sets state, so it does not need to be a dependency.
  }, [job.id]);

  const set = (next: boolean) => run(async () => {
    await callAccount(next ? "show_interest" : "take_back_interest", { job: job.id });
    keepWantedJob(undefined);
    setInterested(next);
  });

  return (
    <div className="answer">
      {interested ? (
        <div className="form-actions" role="status">
          <p><strong>{job.company} can see that you are interested.</strong></p>
          <button type="button" className="secondary" disabled={busy} onClick={() => set(false)}>Take it back</button>
        </div>
      ) : paused ? (
        <p className="notice">Your profile is paused, so companies cannot see you. <Link href="/candidate">Turn it on</Link> to answer this job.</p>
      ) : (
        <button type="button" className="primary" disabled={busy} onClick={() => set(true)}>I am interested</button>
      )}
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      {!paused && <p className="hint">{interested ? "If they open your contact details, you see it on your Candidate page." : `${job.company} will see your profile and that you want this job.`}</p>}
    </div>
  );
}
