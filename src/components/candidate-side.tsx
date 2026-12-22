"use client";

import { useEffect, useState } from "react";
import { fromStored } from "@/lib/accounts/candidate-profile";
import { accountClient, callAccount } from "@/lib/accounts/client";
import type { ContactMethod } from "@/lib/matching/types";
import { useAccounts, useAction, type Account } from "./account-store";
import { CandidateSignup } from "./candidate-signup";
import { AccountProblem, SignIn, WrongSide } from "./sign-in";

export function CandidateSide() {
  const { ready, account, problem } = useAccounts();
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (problem && !account) return <AccountProblem />;
  if (!account) {
    return (
      <main className="form-page">
        <h1>Let the right recruiters find you</h1>
        <p className="lead">Add your resume once. When a job fits your skills, an approved recruiter can contact you.</p>
        <ul className="steps promises">
          <li>You choose what recruiters can see.</li>
          <li>Every recruiter is checked by a person first.</li>
          <li>You see which company opened your details.</li>
        </ul>
        <SignIn returnTo="/candidate" label="Your email" hint="We send a code to confirm it is yours. Gmail is fine." providers={["google", "linkedin_oidc"]} />
      </main>
    );
  }
  if (account.recruiter) return <WrongSide title="This is a recruiter account" message="Sign in with a personal email to add your own profile." />;
  if (!account.candidate) return <CandidateSignup email={account.email} />;
  return <Profile email={account.email} candidate={account.candidate} />;
}

type Opened = { id: string; recruiter: string; company: string; website: string; job: string; openedAt: string; reported: boolean };

function Profile({ email, candidate }: { email: string; candidate: NonNullable<Account["candidate"]> }) {
  const { refresh, signOut } = useAccounts();
  const { busy, problem, run } = useAction();
  const [opens, setOpens] = useState<Opened[]>();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  const loadOpens = async () => setOpens(await callAccount<Opened[]>("my_contact_opens"));

  useEffect(() => {
    void run(loadOpens);
    // Load once when the profile opens.
  }, []);

  if (editing) return <CandidateSignup email={email} onCancel={() => setEditing(false)} />;

  const { name, paused, shares } = candidate;
  const { yearsExperience, location } = fromStored({ id: "me", name, profile: candidate.profile });
  const shared: Record<ContactMethod, [string, string | null]> = {
    linkedin: ["LinkedIn", candidate.linkedin],
    email: ["Email", candidate.email],
    phone: ["Phone", candidate.phone],
    whatsapp: ["WhatsApp", candidate.phone],
  };

  return (
    <main className="form-page">
      <h1>{paused ? "Your profile is paused" : `${name.split(" ")[0]}, recruiters can now find you`}</h1>
      <p className="lead">{paused ? "Recruiters cannot see you until you turn it back on." : "You appear when a job fits your skills and experience."}</p>
      <section className="shared">
        <h2>What approved recruiters see</h2>
        <dl>
          <div><dt>Name</dt><dd>{name}</dd></div>
          <div><dt>Experience</dt><dd>{yearsExperience >= 1 ? `${yearsExperience} years` : "Fresher"}</dd></div>
          {location && <div><dt>City</dt><dd>{location}</dd></div>}
          {shares.map((method) => <div key={method}><dt>{shared[method][0]}</dt><dd>{shared[method][1]}</dd></div>)}
        </dl>
        <p className="hint">They also see the work, projects and skills in your resume. Contact details show only when they choose to contact you.</p>
      </section>

      <section className="shared">
        <h2>Who opened your contact details</h2>
        {opens?.length === 0 && <p className="hint">Nobody yet. Companies appear here when they do.</p>}
        <ul className="opens">
          {opens?.map((open) => <OpenedBy key={open.id} open={open} onReported={loadOpens} />)}
        </ul>
      </section>

      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <div className="form-actions">
        <button type="button" className="secondary" disabled={busy} onClick={() => run(async () => { await callAccount("set_paused", { paused: !paused }); await refresh(); })}>{paused ? "Turn my profile on" : "Pause my profile"}</button>
        <button type="button" className="secondary" onClick={() => setEditing(true)}>Replace my resume</button>
        <button type="button" className="text-button" onClick={signOut}>Sign out</button>
        {confirming ? (
          <>
            <button type="button" className="secondary danger" disabled={busy} onClick={() => run(async () => { await callAccount("delete_my_account"); await accountClient()?.auth.signOut({ scope: "local" }); })}>Yes, delete everything</button>
            <button type="button" className="text-button" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="text-button" onClick={() => setConfirming(true)}>Delete my account</button>
        )}
      </div>
      <p className="safety"><strong>Never pay for a job.</strong> A real recruiter will not ask you for a fee, a deposit, an OTP or bank details.</p>
    </main>
  );
}

const REASONS = [["money", "Asked me for money or bank details"], ["fake", "The job or company looks fake"], ["other", "Something else"]] as const;

function OpenedBy({ open, onReported }: { open: Opened; onReported: () => Promise<void> }) {
  const { busy, problem, run } = useAction();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<string>("money");
  const [note, setNote] = useState("");
  return (
    <li>
      <p><strong>{open.company}</strong> ({open.website})</p>
      <p>{open.recruiter}, for {open.job}, on {new Date(open.openedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</p>
      {open.reported ? (
        <p className="hint">You reported this recruiter. Thank you.</p>
      ) : reporting ? (
        <form onSubmit={(event) => { event.preventDefault(); void run(async () => { await callAccount("report_recruiter", { open_id: open.id, reason, note }); await onReported(); }); }}>
          <label className="field"><span className="field-label">What happened?</span>
            <select value={reason} onChange={(event) => setReason(event.target.value)}>{REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </label>
          <label className="field"><span className="field-label">Details, optional</span>
            <textarea rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          {problem && <p className="field-problem" role="alert">{problem}</p>}
          <div className="form-actions">
            <button type="submit" className="primary" disabled={busy}>Send report</button>
            <button type="button" className="text-button" onClick={() => setReporting(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="text-button" onClick={() => setReporting(true)}>Report this recruiter</button>
      )}
    </li>
  );
}
