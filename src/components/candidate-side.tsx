"use client";

import { useEffect, useState } from "react";
import { coloursOf, type Aura } from "@/lib/aura";
import { fromStored } from "@/lib/accounts/candidate-profile";
import { wantedJob } from "@/lib/accounts/wanted-job";
import { accountClient, callAccount } from "@/lib/accounts/client";
import type { ContactMethod } from "@/lib/matching/types";
import { useAccounts, useAction, type Account } from "./account-store";
import { AuraEditor } from "./aura-editor";
import { CandidateSignup } from "./candidate-signup";
import { CandidateStart } from "./candidate-start";
import { BLUE, Light } from "./light";
import { BinMark, FileMark, PauseMark, PlayMark } from "./marks";
import { MyInterests } from "./my-interests";
import { SideLock } from "./side-lock";
import { AccountProblem } from "./sign-in";

export const CandidateSide = () => <SideLock side="candidate"><Looking /></SideLock>;

function Looking() {
  const { ready, account, problem } = useAccounts();
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (problem && !account) return <AccountProblem />;
  if (!account) return <CandidateStart />;
  if (!account.candidate) return <CandidateSignup email={account.email} />;
  return <Profile email={account.email} candidate={account.candidate} />;
}

type Opened = { id: string; recruiter: string; company: string; website: string; job: string; openedAt: string; reported: boolean };

function Profile({ email, candidate }: { email: string; candidate: NonNullable<Account["candidate"]> }) {
  const { refresh } = useAccounts();
  const { busy, problem, run } = useAction();
  const [opens, setOpens] = useState<Opened[]>();
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState(false);
  /** Someone who signed up to answer a job sees that question first. */
  const [cameForJob] = useState(() => wantedJob() !== undefined);
  const loadOpens = async () => setOpens(await callAccount<Opened[]>("my_contact_opens"));

  useEffect(() => {
    void run(loadOpens);
    // Load once when the profile opens.
  }, []);

  const { name, paused, shares, emailAlerts } = candidate;
  const { yearsExperience, location, aura = { words: [] } } = fromStored({ id: "me", name, profile: candidate.profile });
  const shared: Record<ContactMethod, [string, string | null]> = {
    linkedin: ["LinkedIn", candidate.linkedin],
    email: ["Email", candidate.email],
    phone: ["Phone", candidate.phone],
    whatsapp: ["WhatsApp", candidate.phone],
  };

  if (!opens && !problem) return <main className="form-page" aria-busy="true" />;
  if (editing) return <CandidateSignup email={email} aura={aura} onCancel={() => setEditing(false)} />;

  const firstName = name.split(" ")[0];
  // The newest company that opened the details, unless the candidate reported it.
  const met = paused ? undefined : opens?.find(({ reported }) => !reported);
  const { ring, core } = coloursOf(aura.light);

  return (
    <main className="form-page">
      {cameForJob && <MyInterests paused={paused} />}
      <section className={`meeting ${met ? "meeting-two" : ""} ${paused ? "meeting-off" : ""}`}>
        <Light ring={ring} core={core} />
        {met && <Light {...BLUE} />}
        <p><strong>{firstName}</strong>{aura.words.length > 0 && <span>{aura.words.join(", ").toLowerCase()}</span>}</p>
        {met && <p><strong>{met.company}</strong><span>{met.job}</span></p>}
        {met && <h1>You overlap</h1>}
      </section>
      {met ? (
        <p className="lead">{met.company} opened your contact details for {met.job}. They may write or call you soon.</p>
      ) : (
        <>
          <h1>{paused ? "Your profile is paused" : `${firstName}, recruiters can now find you`}</h1>
          <p className="lead">{paused ? "Recruiters cannot see you until you turn it back on." : "You appear when a job fits your skills and experience. You can also answer open jobs yourself."}</p>
        </>
      )}
      {!cameForJob && <MyInterests paused={paused} />}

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

      <MyLight candidate={candidate} aura={aura} />

      <section className="shared">
        <h2>Who opened your contact details</h2>
        {opens?.length === 0 && <p className="hint">Nobody yet. Companies appear here when they do.</p>}
        <ul className="opens">
          {opens?.map((open) => <OpenedBy key={open.id} open={open} onReported={loadOpens} />)}
        </ul>
        {emailAlerts !== undefined && (
          <div className="form-actions spaced">
            <button type="button" className="ai-button" aria-pressed={emailAlerts} disabled={busy} onClick={() => run(async () => { await callAccount("set_email_alerts", { wanted: !emailAlerts }); await refresh(); })}>
              Email me when this happens <span className="ai-state" aria-hidden="true">{emailAlerts ? "On" : "Off"}</span>
            </button>
          </div>
        )}
      </section>

      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <div className="form-actions">
        <button type="button" className="secondary" disabled={busy} onClick={() => run(async () => { await callAccount("set_paused", { paused: !paused }); await refresh(); })}>{paused ? <><PlayMark />Turn my profile on</> : <><PauseMark />Pause my profile</>}</button>
        <button type="button" className="secondary" onClick={() => setEditing(true)}><FileMark />Replace my resume</button>
        {confirming ? (
          <>
            <button type="button" className="secondary danger" disabled={busy} onClick={() => run(async () => { await callAccount("delete_my_account"); await accountClient()?.auth.signOut({ scope: "local" }); })}><BinMark />Yes, delete everything</button>
            <button type="button" className="text-button" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="text-button danger" onClick={() => setConfirming(true)}><BinMark />Delete my account</button>
        )}
      </div>
      <p className="safety"><strong>Never pay for a job.</strong> A real recruiter will not ask you for a fee, a deposit, an OTP or bank details.</p>
    </main>
  );
}

/** Saves a new light on its own, without asking for the resume again. */
function MyLight({ candidate, aura }: { candidate: NonNullable<Account["candidate"]>; aura: Aura }) {
  const { refresh } = useAccounts();
  const { busy, problem, run } = useAction();
  const [changed, setChanged] = useState<Aura>();

  const save = () => run(async () => {
    const { name, phone, linkedin, shares, profile } = candidate;
    await callAccount("save_candidate", {
      details: { name, phone: phone ?? "", linkedin: linkedin ?? "", shares, agreed: true },
      profile: { ...(profile as object), aura: changed },
    });
    await refresh();
    setChanged(undefined);
  });

  return (
    <section className="shared">
      <h2>How you like to work</h2>
      <AuraEditor aura={changed ?? aura} onChange={setChanged} />
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      {changed && (
        <div className="form-actions spaced">
          <button type="button" className="primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save my light"}</button>
          <button type="button" className="text-button" disabled={busy} onClick={() => setChanged(undefined)}>Keep the old one</button>
        </div>
      )}
      <p className="hint">Approved recruiters see this beside your name. It never changes your score.</p>
    </section>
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
