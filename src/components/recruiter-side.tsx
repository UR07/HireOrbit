"use client";

import { useEffect, useState } from "react";
import { fromStored } from "@/lib/accounts/candidate-profile";
import { callAccount } from "@/lib/accounts/client";
import { emailDomain, PUBLIC_MAIL } from "@/lib/accounts/recruiter-checks";
import type { Candidate, ContactMethod } from "@/lib/matching/types";
import { useAccounts, useAction, type Account, type JobPost } from "./account-store";
import { RecruiterSignup } from "./recruiter-signup";
import { SideLock } from "./side-lock";
import { AccountProblem, SignIn, WrongSide } from "./sign-in";
import { Workspace } from "./workspace";

export const RecruiterSide = () => <SideLock side="recruiter"><Recruiting /></SideLock>;

function Recruiting() {
  const { ready, account, problem } = useAccounts();
  const [demo, setDemo] = useState(false);
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (demo && !account) return <Demo onLeave={() => setDemo(false)} />;
  if (problem && !account) return <AccountProblem />;
  if (!account) {
    return (
      <main className="split">
        <section className="split-head">
          <h1>Reach people who fit, and see when they can start</h1>
          <p className="lead">Candidates trust us with their future, so every recruiter is checked before seeing anyone.</p>
          <ol className="steps">
            <li><strong>Who you are.</strong> Sign in with LinkedIn, or with your company email.</li>
            <li><strong>Company proof.</strong> Your profile, website and registration must agree.</li>
            <li><strong>Human review.</strong> A person approves you. Then candidates appear.</li>
          </ol>
        </section>
        <section className="split-body">
          <h2>Sign in to post a job</h2>
          <SignIn returnTo="/recruiter" label="Official work email" hint="Gmail, Yahoo and similar are not accepted." providers={["linkedin_oidc"]} workOnly />
          <div className="tip">
            <h2>Just looking?</h2>
            <p>The demo uses invented people and needs no sign in.</p>
            <p className="form-actions spaced"><button type="button" className="secondary" onClick={() => setDemo(true)}>Try with sample people</button></p>
          </div>
        </section>
      </main>
    );
  }
  if (!account.recruiter && !account.linkedin && PUBLIC_MAIL.has(emailDomain(account.email) ?? "")) {
    return <WrongSide title="Use your company email" message="Recruiters sign in with LinkedIn or an official work email, not a personal one such as Gmail." />;
  }
  if (!account.recruiter || account.recruiter.status === "rejected") return <RecruiterSignup account={account} />;
  if (account.recruiter.status === "suspended") {
    return <WrongSide title="Your account is suspended" message={account.recruiter.note ?? "A reviewer paused this account."} />;
  }
  return <Live account={account} recruiter={account.recruiter} />;
}

function Live({ account, recruiter }: { account: Account; recruiter: NonNullable<Account["recruiter"]> }) {
  const { refresh } = useAccounts();
  const { problem, run } = useAction();
  const [people, setPeople] = useState<Candidate[]>([]);
  const approved = recruiter.status === "approved";
  const anyJob = account.jobs[0]?.id;

  useEffect(() => {
    if (!approved || !anyJob) {
      setPeople([]);
      return;
    }
    let current = true;
    void run(async () => {
      const rows = await callAccount<Parameters<typeof fromStored>[0][]>("list_candidates", { job: anyJob });
      if (current) setPeople(rows.map(fromStored));
    });
    return () => { current = false; };
    // `run` only sets state, so it does not need to be a dependency.
  }, [approved, anyJob]);

  return (
    <>
      <div className={`status status-${recruiter.status}`} role="status">
        {approved ? (
          <p><strong>{recruiter.company} is approved.</strong> {anyJob ? `${people.length} real ${people.length === 1 ? "candidate" : "candidates"} available.` : "Post a job to see real candidates."}</p>
        ) : (
          <p><strong>{recruiter.company} is under review.</strong> Post your jobs now and try them on sample people. Real candidates appear once a person approves your company.</p>
        )}
        {!approved && <button type="button" className="secondary" onClick={refresh}>Check again</button>}
        {problem && <p className="field-problem" role="alert">{problem}</p>}
      </div>
      <Workspace
        jobs={account.jobs}
        people={people}
        live={approved}
        keepDates
        onPost={async (title, body) => { await callAccount("post_job", { title, body }); await refresh(); }}
        onClose={async (job) => { await callAccount("close_job", { job }); await refresh(); }}
        onOpenContact={(candidate, job) => callAccount<Partial<Record<ContactMethod, string>>>("open_contact", { candidate, job })}
      />
    </>
  );
}

const nobody: Candidate[] = [];

function Demo({ onLeave }: { onLeave: () => void }) {
  const [jobs, setJobs] = useState<JobPost[]>([]);
  return (
    <>
      <div className="status status-review" role="status">
        <p><strong>Demo.</strong> Every person here is invented, and nothing you add is saved.</p>
        <button type="button" className="text-button" onClick={onLeave}>Leave the demo</button>
      </div>
      <Workspace
        jobs={jobs}
        people={nobody}
        onPost={async (title, text) => setJobs((current) => [{ id: crypto.randomUUID(), title, text }, ...current])}
        onClose={async (id) => setJobs((current) => current.filter((job) => job.id !== id))}
      />
    </>
  );
}
