"use client";

import { useAccounts } from "./account-store";
import { RecruiterSignup } from "./recruiter-signup";
import { Workspace } from "./workspace";

export function RecruiterSide() {
  const { ready, recruiter, update } = useAccounts();
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (!recruiter) return <RecruiterSignup onDone={(details) => update({ recruiter: { details, status: "review" } })} />;

  const { details, status } = recruiter;
  return (
    <>
      <div className={`status status-${status}`} role="status">
        {status === "review" ? (
          <>
            <p><strong>{details.company} is under review.</strong> You can post jobs and see matches now. Contact details open once a person approves your company.</p>
            <button type="button" className="secondary" onClick={() => update({ recruiter: { details, status: "approved" } })}>Approve (preview only)</button>
          </>
        ) : (
          <p><strong>{details.company} is approved.</strong> Signed in as {details.name}, {details.workEmail}</p>
        )}
        <button type="button" className="text-button" onClick={() => update({ recruiter: undefined, jobs: [] })}>Sign out</button>
      </div>
      <Workspace canContact={status === "approved"} />
    </>
  );
}
