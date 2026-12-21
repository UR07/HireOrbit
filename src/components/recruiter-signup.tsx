"use client";

import { useState, type FormEvent } from "react";
import { checkRecruiter, type ProofKind, type RecruiterDetails, type RecruiterProblems } from "@/lib/accounts/recruiter-checks";
import { Field, focusFirstProblem } from "./field";

const blank: RecruiterDetails = { name: "", jobTitle: "", company: "", website: "", workEmail: "", hiringFor: "own", proofKind: "gstin", proof: "" };

const PROOF: Record<ProofKind, { option: string; label: string; hint: string }> = {
  gstin: { option: "GSTIN", label: "GSTIN", hint: "15 characters, on any company invoice." },
  cin: { option: "CIN, for registered companies", label: "CIN", hint: "21 characters, on the company's incorporation certificate." },
  linkedin: { option: "LinkedIn company page, if not registered yet", label: "LinkedIn company page", hint: "Review takes longer without a registration number." },
};

export function RecruiterSignup({ onDone }: { onDone: (details: RecruiterDetails) => void }) {
  const [details, setDetails] = useState(blank);
  const [problems, setProblems] = useState<RecruiterProblems>({});
  const set = (change: Partial<RecruiterDetails>) => {
    setDetails({ ...details, ...change });
    const rest = { ...problems };
    for (const key of Object.keys(change) as (keyof RecruiterDetails)[]) delete rest[key];
    setProblems(rest);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = checkRecruiter(details);
    setProblems(found);
    if (Object.keys(found).length) focusFirstProblem(event.currentTarget);
    else onDone(details);
  }

  const proof = PROOF[details.proofKind];
  return (
    <main className="form-page">
      <h1>Verify that you hire for a company</h1>
      <p className="lead">Candidates trust us with their future, so every recruiter is checked before seeing anyone&apos;s contact details.</p>
      <ol className="steps">
        <li><strong>Official email.</strong> We send a code to your company address.</li>
        <li><strong>Company proof.</strong> Your email, website and registration must agree.</li>
        <li><strong>Human review.</strong> A person approves you. Then contact details open.</li>
      </ol>
      <form onSubmit={submit} noValidate>
        <div className="field-row">
          <Field label="Your full name" autoComplete="name" value={details.name} problem={problems.name} onChange={(name) => set({ name })} />
          <Field label="Your job title" autoComplete="organization-title" placeholder="HR Manager" value={details.jobTitle} problem={problems.jobTitle} onChange={(jobTitle) => set({ jobTitle })} />
        </div>
        <div className="field-row">
          <Field label="Company name" autoComplete="organization" value={details.company} problem={problems.company} onChange={(company) => set({ company })} />
          <Field label="Company website" inputMode="url" autoComplete="url" placeholder="company.com" value={details.website} problem={problems.website} onChange={(website) => set({ website })} />
        </div>
        <Field label="Official work email" type="email" autoComplete="email" placeholder="you@company.com" hint="It must be at your company's website. Gmail, Yahoo and similar are not accepted." value={details.workEmail} problem={problems.workEmail} onChange={(workEmail) => set({ workEmail })} />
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
        <button type="submit" className="primary">Send for review</button>
        <p className="hint">This preview checks what you type but does not send the email code yet.</p>
      </form>
    </main>
  );
}
