"use client";

import { useState, type FormEvent } from "react";
import { buildProfile, checkCandidate, CONTACT_METHODS, detailsFrom, toStored, type CandidateDetails, type CandidateProblems } from "@/lib/accounts/candidate-profile";
import { callAccount } from "@/lib/accounts/client";
import type { Candidate, ContactMethod } from "@/lib/matching/types";
import { CITY_NAMES } from "@/lib/matching/vocabulary";
import { parseResume } from "@/lib/resume/parse-resume";
import { linkedinProfile } from "@/lib/accounts/linkedin";
import { readResumeFile, ResumeFileError } from "@/lib/resume/read-file";
import { draftOf, keepStart, savedStart, type Start } from "@/lib/start-date";
import type { WorkStyle } from "@/lib/work-style";
import { useAccounts, useAction } from "./account-store";
import { Field, focusFirstProblem } from "./field";
import { StartPicker } from "./start-picker";
import { WorkStyleEditor } from "./work-style";

const SHARES: [ContactMethod, string][] = [["linkedin", "LinkedIn"], ["email", "Email"], ["phone", "Phone call"], ["whatsapp", "WhatsApp"]];

export function CandidateSignup({ email, current, onCancel }: { email: string; /** What a new resume must not lose from the profile it replaces. */ current?: { aura?: WorkStyle; start: Start }; onCancel?: () => void }) {
  const { refresh } = useAccounts();
  const { busy, problem, run } = useAction();
  const [resume, setResume] = useState<Candidate>();
  const [details, setDetails] = useState<CandidateDetails>();
  const [problems, setProblems] = useState<CandidateProblems>({});
  const [fileProblem, setFileProblem] = useState("");
  const [reading, setReading] = useState(false);

  async function chooseFile(file: File) {
    setReading(true);
    setFileProblem("");
    try {
      const { text, links } = await readResumeFile(file);
      const read = parseResume(text, file.name, "me", { links });
      setResume(read);
      const filled = detailsFrom(read);
      // The date they chose here is newer than the one in the resume.
      const start = current?.start.noticeDays === undefined ? savedStart() : current.start;
      setDetails({ ...filled, email, ...(start && { start: draftOf(start) }), ...(current?.aura && { aura: current.aura }) });
      setProblems({});
    } catch (error) {
      setFileProblem(error instanceof ResumeFileError ? error.message : "This resume could not be read.");
    }
    setReading(false);
  }

  if (!resume || !details) {
    return (
      <main className="split">
        <section className="split-head">
          <h1>Add your resume</h1>
          <p className="lead">We fill in your profile from it. You check everything and choose what recruiters can see.</p>
        </section>
        <section className="split-body">
          <label className="upload upload-large">
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              disabled={reading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void chooseFile(file);
              }}
            />
            <span>{reading ? "Reading your resume…" : "Choose your resume"}</span>
          </label>
          <p className="hint">PDF, Word or text, up to 8 MB. The file itself is not uploaded or kept.</p>
          {fileProblem && <p className="field-problem" role="alert">{fileProblem}</p>}
          <div className="tip">
            <h2>No resume ready?</h2>
            <p>Open your own LinkedIn profile on a computer, choose Resources or More, then Save to PDF. Add that file here.</p>
          </div>
          {onCancel ? <p className="form-actions spaced"><button type="button" className="text-button" onClick={onCancel}>Keep my current profile</button></p> : <p className="hint spaced">Signed in as {email}</p>}
        </section>
      </main>
    );
  }

  const set = (change: Partial<CandidateDetails>) => {
    setDetails({ ...details, ...change });
    const rest = { ...problems };
    for (const key of Object.keys(change) as (keyof CandidateDetails)[]) delete rest[key];
    // Contact fields are only required while they are shared.
    if (change.shares) for (const field of ["linkedin", "email", "phone"] as const) delete rest[field];
    setProblems(rest);
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = checkCandidate(details!);
    setProblems(found);
    if (Object.keys(found).length) {
      focusFirstProblem(event.currentTarget);
      return;
    }
    const { name, phone, linkedin, agreed, shares } = details!;
    void run(async () => {
      await callAccount("save_candidate", {
        details: { name, phone, linkedin: linkedinProfile(linkedin) ?? "", agreed, shares: CONTACT_METHODS.filter((method) => shares[method]) },
        profile: toStored(buildProfile(resume!, details!)),
      });
      keepStart(undefined);
      await refresh();
      onCancel?.();
    });
  }

  return (
    <main className="form-page">
      <h1>Check your profile</h1>
      <p className="lead">We filled this in from {resume.fileName}. Correct anything that is wrong.</p>
      <form onSubmit={submit} noValidate>
        <h2>About you</h2>
        <Field label="Full name" autoComplete="name" value={details.name} problem={problems.name} onChange={(name) => set({ name })} />
        <div className="field-row">
          <Field label="Years of paid work" inputMode="decimal" hint="Use 0 if you are a fresher." value={details.yearsExperience} problem={problems.yearsExperience} onChange={(yearsExperience) => set({ yearsExperience })} />
          <div className="field">
            <label className="field-label" htmlFor="city">City</label>
            <select id="city" value={details.location} onChange={(event) => set({ location: event.target.value })}>
              <option value="">Not in this list</option>
              {CITY_NAMES.map((city) => <option key={city}>{city}</option>)}
            </select>
            <p className="hint">Town not listed? Pick the nearest city.</p>
          </div>
        </div>
        <div className="field-row">
          <Field label="Expected salary, LPA, optional" inputMode="decimal" value={details.expectedSalaryLpa} problem={problems.expectedSalaryLpa} onChange={(expectedSalaryLpa) => set({ expectedSalaryLpa })} />
        </div>
        <label className="check"><input type="checkbox" checked={details.willingToRelocate} onChange={(event) => set({ willingToRelocate: event.target.checked })} /> I am willing to move for work</label>

        <h2>When you could start</h2>
        <p className="hint">Recruiters see this date beside your name. Leave it out if you are not sure.</p>
        <StartPicker value={details.start} onChange={(start) => set({ start })} />

        <h2>How you like to work</h2>
        <p className="hint">Recruiters see this beside your name. It never changes your score, and it is optional.</p>
        <WorkStyleEditor style={details.aura} onChange={(next) => set({ aura: next })} />

        <h2>How recruiters reach you</h2>
        <Field label="LinkedIn profile, recommended" inputMode="url" placeholder="linkedin.com/in/yourname" hint="Recruiters can see your work and message you there." value={details.linkedin} problem={problems.linkedin} onChange={(linkedin) => set({ linkedin })} />
        <div className="field-row">
          <Field label="Email" type="email" readOnly value={details.email} hint="The one you signed in with." onChange={() => {}} />
          <Field label="Phone, optional" type="tel" autoComplete="tel" value={details.phone} problem={problems.phone} onChange={(phone) => set({ phone })} />
        </div>
        <fieldset>
          <legend className="field-label">Let approved recruiters use</legend>
          {SHARES.map(([method, label]) => (
            <label key={method} className="check">
              <input type="checkbox" checked={details.shares[method]} aria-invalid={Boolean(problems.shares)} onChange={(event) => set({ shares: { ...details.shares, [method]: event.target.checked } })} /> {label}
            </label>
          ))}
          {problems.shares && <p className="field-problem">{problems.shares}</p>}
        </fieldset>

        <div className="field">
          <label className="check agree">
            <input type="checkbox" checked={details.agreed} aria-invalid={Boolean(problems.agreed)} onChange={(event) => set({ agreed: event.target.checked })} />
            <span>I agree that approved recruiters may see this profile and contact me about jobs. I can pause or delete it at any time.</span>
          </label>
          {problems.agreed && <p className="field-problem">{problems.agreed}</p>}
        </div>
        {problem && <p className="field-problem" role="alert">{problem}</p>}
        <div className="form-actions">
          <button type="submit" className="primary" disabled={busy}>{busy ? "Saving…" : "Show me to recruiters"}</button>
          <button type="button" className="text-button" onClick={() => { setResume(undefined); setDetails(undefined); }}>Use another resume</button>
        </div>
      </form>
    </main>
  );
}
