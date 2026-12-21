"use client";

import { useState, type FormEvent } from "react";
import { callAccount } from "@/lib/accounts/client";
import { checkRecruiter, websiteDomain, type ProofKind, type RecruiterDetails, type RecruiterProblems } from "@/lib/accounts/recruiter-checks";
import { linkedinProfile } from "@/lib/accounts/linkedin";
import { useAccounts, useAction, type Account } from "./account-store";
import { Field, focusFirstProblem } from "./field";

const blank: RecruiterDetails = { name: "", jobTitle: "", company: "", website: "", workEmail: "", linkedin: "", hiringFor: "own", proofKind: "gstin", proof: "" };

const PROOF: Record<ProofKind, { option: string; label: string; hint: string }> = {
  gstin: { option: "GSTIN", label: "GSTIN", hint: "15 characters, on any company invoice." },
  cin: { option: "CIN, for registered companies", label: "CIN", hint: "21 characters, on the company's incorporation certificate." },
  linkedin: { option: "LinkedIn company page, if not registered yet", label: "LinkedIn company page", hint: "Review takes longer without a registration number." },
};

export function RecruiterSignup({ account }: { account: Account }) {
  const { refresh, signOut } = useAccounts();
  const { busy, problem, run } = useAction();
  // A refused company starts from its earlier answers.
  const [details, setDetails] = useState<RecruiterDetails>({ ...blank, name: account.linkedinName ?? "", ...account.recruiter, ...(!account.linkedin && { workEmail: account.email }) });
  const [problems, setProblems] = useState<RecruiterProblems>({});
  const set = (change: Partial<RecruiterDetails>) => {
    setDetails({ ...details, ...change });
    const rest = { ...problems };
    for (const key of Object.keys(change) as (keyof RecruiterDetails)[]) delete rest[key];
    // The email is compared with the website, so a new website needs a new check.
    if (change.website !== undefined) delete rest.workEmail;
    setProblems(rest);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = checkRecruiter(details, account.linkedin);
    setProblems(found);
    if (Object.keys(found).length) {
      focusFirstProblem(event.currentTarget);
      return;
    }
    void run(async () => {
      await callAccount("submit_recruiter", { details: { ...details, website: websiteDomain(details.website), linkedin: linkedinProfile(details.linkedin) ?? "" } });
      await refresh();
    });
  }

  const proof = PROOF[details.proofKind];
  return (
    <main className="form-page">
      <h1>Verify that you hire for a company</h1>
      <p className="lead">Signed in {account.linkedin ? "with LinkedIn " : ""}as {account.email}. <button type="button" className="text-button" onClick={signOut}>Use another account</button></p>
      {account.recruiter?.status === "rejected" && (
        <p className="notice-box" role="status"><strong>Your last request was not approved.</strong> {account.recruiter.note ?? "Check the details below and send it again."}</p>
      )}
      <form onSubmit={submit} noValidate>
        <div className="field-row">
          <Field label="Your full name" autoComplete="name" value={details.name} problem={problems.name} onChange={(name) => set({ name })} />
          <Field label="Your job title" autoComplete="organization-title" placeholder="HR Manager" value={details.jobTitle} problem={problems.jobTitle} onChange={(jobTitle) => set({ jobTitle })} />
        </div>
        <div className="field-row">
          <Field label="Company name" autoComplete="organization" value={details.company} problem={problems.company} onChange={(company) => set({ company })} />
          <Field label="Company website" inputMode="url" autoComplete="url" placeholder="company.com" value={details.website} problem={problems.website} onChange={(website) => set({ website })} />
        </div>
        {account.linkedin ? (
          <div className="field-row">
            <Field label="Your LinkedIn profile" inputMode="url" placeholder="linkedin.com/in/yourname" hint="It should show that you work at this company." value={details.linkedin} problem={problems.linkedin} onChange={(linkedin) => set({ linkedin })} />
            <Field label="Work email" type="email" autoComplete="email" placeholder="you@company.com" hint="At your company's website, not Gmail." value={details.workEmail} problem={problems.workEmail} onChange={(workEmail) => set({ workEmail })} />
          </div>
        ) : (
          problems.workEmail && <p className="field-problem" role="alert">{problems.workEmail}</p>
        )}
        <div className="field-row">
          <div className="field">
            <label className="field-label" htmlFor="proof-kind">Company proof</label>
            <select id="proof-kind" value={details.proofKind} onChange={(event) => set({ proofKind: event.target.value as ProofKind, proof: "" })}>
              {Object.entries(PROOF).map(([kind, { option }]) => <option key={kind} value={kind}>{option}</option>)}
            </select>
          </div>
          <Field label={proof.label} hint={proof.hint} value={details.proof} problem={problems.proof} onChange={(value) => set({ proof: value })} />
        </div>
        <fieldset>
          <legend className="field-label">Who are you hiring for?</legend>
          <label className="check"><input type="radio" name="hiring-for" checked={details.hiringFor === "own"} onChange={() => set({ hiringFor: "own" })} /> My own company</label>
          <label className="check"><input type="radio" name="hiring-for" checked={details.hiringFor === "clients"} onChange={() => set({ hiringFor: "clients" })} /> Clients of my agency</label>
        </fieldset>
        {problem && <p className="field-problem" role="alert">{problem}</p>}
        <button type="submit" className="primary" disabled={busy}>{busy ? "Sending…" : "Send for review"}</button>
      </form>
    </main>
  );
}
