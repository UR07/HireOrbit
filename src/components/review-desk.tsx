"use client";

import { useEffect, useState } from "react";
import { callAccount } from "@/lib/accounts/client";
import type { RecruiterDetails } from "@/lib/accounts/recruiter-checks";
import { useAccounts, useAction, type RecruiterStatus } from "./account-store";
import { AccountProblem, SignIn, WrongSide } from "./sign-in";

type Entry = RecruiterDetails & {
  id: string;
  status: RecruiterStatus;
  note: string | null;
  submittedAt: string;
  emailConfirmed: boolean;
  linkedinAccount: { name: string | null; picture: string | null } | null;
  reports: { reason: "money" | "fake" | "other"; note: string | null }[];
};

export function ReviewDesk() {
  const { ready, account, problem } = useAccounts();
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (problem && !account) return <AccountProblem />;
  if (!account) {
    return (
      <main className="form-page">
        <h1>Review recruiters</h1>
        <p className="lead">Only HireOrbit reviewers can open this page.</p>
        <SignIn returnTo="/review" label="Reviewer email" hint="We send a code to confirm it is yours." />
      </main>
    );
  }
  if (!account.admin) return <WrongSide title="You are not a reviewer" message="This email is not on the reviewer list." />;
  return <Queue />;
}

function Queue() {
  const { signOut } = useAccounts();
  const { problem, run } = useAction();
  const [entries, setEntries] = useState<Entry[]>();
  const load = async () => setEntries(await callAccount<Entry[]>("review_queue"));

  useEffect(() => {
    void run(load);
    // Load once when the page opens.
  }, []);

  const waiting = entries?.filter(({ status }) => status === "review" || status === "suspended") ?? [];
  const decided = entries?.filter(({ status }) => status === "approved" || status === "rejected") ?? [];
  return (
    <main className="form-page">
      <h1>{entries ? (waiting.length ? `${waiting.length} waiting for you` : "Nothing to review") : "Loading"}</h1>
      <p className="lead">Approve a company only when the person, website and registration all belong together.</p>
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <ul className="queue">{waiting.map((entry) => <ReviewCard key={entry.id} entry={entry} onDone={load} />)}</ul>
      {decided.length > 0 && (
        <>
          <h2 className="queue-title">Already decided</h2>
          <ul className="queue">{decided.map((entry) => <ReviewCard key={entry.id} entry={entry} onDone={load} />)}</ul>
        </>
      )}
      <div className="form-actions spaced">
        <button type="button" className="secondary" onClick={() => run(load)}>Refresh</button>
        <button type="button" className="text-button" onClick={signOut}>Sign out</button>
      </div>
    </main>
  );
}

const STATUS_NAMES: Record<RecruiterStatus, string> = { review: "Waiting", approved: "Approved", rejected: "Refused", suspended: "Suspended" };
const REASON_NAMES = { money: "Asked for money", fake: "Looks fake", other: "Other" };
const OFFICIAL_SEARCH = {
  gstin: ["Check on the GST portal", "https://services.gst.gov.in/services/searchtp"],
  cin: ["Check on the MCA portal", "https://www.mca.gov.in/"],
} as const;

function ReviewCard({ entry, onDone }: { entry: Entry; onDone: () => Promise<void> }) {
  const { busy, problem, run } = useAction();
  const [note, setNote] = useState("");
  const decide = (decision: "approved" | "rejected" | "suspended") =>
    run(async () => {
      await callAccount("review_recruiter", { recruiter: entry.id, decision, note });
      setNote("");
      await onDone();
    });

  return (
    <li className="shared">
      <h2>{entry.company} <small>{STATUS_NAMES[entry.status]}</small></h2>
      <dl>
        <div><dt>Person</dt><dd>{entry.name}, {entry.jobTitle}</dd></div>
        <div><dt>Email</dt><dd>{entry.workEmail}, {entry.emailConfirmed ? "confirmed" : "typed in, not confirmed"}</dd></div>
        {entry.linkedinAccount && (
          <div>
            <dt>Signed in to LinkedIn as</dt>
            <dd>
              {entry.linkedinAccount.picture && <img className="account-photo" src={entry.linkedinAccount.picture} alt="" referrerPolicy="no-referrer" />}
              {entry.linkedinAccount.name ?? "No name shared"}
            </dd>
          </div>
        )}
        {entry.linkedin && <div><dt>Profile link</dt><dd><a href={entry.linkedin} target="_blank" rel="noreferrer">Open LinkedIn profile</a></dd></div>}
        <div><dt>Website</dt><dd><a href={`https://${entry.website}`} target="_blank" rel="noreferrer">{entry.website}</a></dd></div>
        <div>
          <dt>Proof</dt>
          <dd>
            {entry.proof}{" "}
            {entry.proofKind !== "linkedin" && <a href={OFFICIAL_SEARCH[entry.proofKind][1]} target="_blank" rel="noreferrer">{OFFICIAL_SEARCH[entry.proofKind][0]}</a>}
          </dd>
        </div>
        <div><dt>Hiring for</dt><dd>{entry.hiringFor === "own" ? "Own company" : "Agency clients"}</dd></div>
        {entry.note && <div><dt>Note</dt><dd>{entry.note}</dd></div>}
      </dl>
      {entry.status === "review" && !entry.emailConfirmed && (
        <div className="tip">
          <h3>Before you approve</h3>
          <ol className="steps">
            <li>The name and photo above match the profile. Anyone can paste someone else's link.</li>
            <li>The profile shows a current job at {entry.company}.</li>
            <li>The profile has real history. A new, empty one is a warning sign.</li>
          </ol>
        </div>
      )}
      {entry.reports.length > 0 && (
        <ul className="problems">
          {entry.reports.map((report, index) => <li key={index}><strong>{REASON_NAMES[report.reason]}</strong> {report.note}</li>)}
        </ul>
      )}
      <label className="field"><span className="field-label">Note to the recruiter, optional</span>
        <input type="text" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <div className="form-actions spaced">
        {entry.status !== "approved" && <button type="button" className="primary" disabled={busy} onClick={() => decide("approved")}>Approve</button>}
        {entry.status === "review" && <button type="button" className="secondary danger" disabled={busy} onClick={() => decide("rejected")}>Refuse</button>}
        {entry.status !== "suspended" && <button type="button" className="secondary danger" disabled={busy} onClick={() => decide("suspended")}>Suspend</button>}
      </div>
    </li>
  );
}
