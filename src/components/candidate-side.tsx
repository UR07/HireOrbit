"use client";

import { useState } from "react";
import type { Candidate, ContactMethod } from "@/lib/matching/types";
import { useAccounts } from "./account-store";
import { CandidateSignup } from "./candidate-signup";

const CONTACT_NAMES: Record<ContactMethod, string> = { linkedin: "LinkedIn", email: "Email", phone: "Phone", whatsapp: "WhatsApp" };

export function CandidateSide() {
  const { ready, candidate, update } = useAccounts();
  const [confirming, setConfirming] = useState(false);
  if (!ready) return <main className="form-page" aria-busy="true" />;
  if (!candidate) return <CandidateSignup onDone={(profile: Candidate) => update({ candidate: { profile, paused: false } })} />;

  const { profile, paused } = candidate;
  const shared = Object.entries(profile.contact) as [ContactMethod, string][];
  return (
    <main className="form-page">
      <h1>{paused ? "Your profile is paused" : `${profile.name.split(" ")[0]}, recruiters can now find you`}</h1>
      <p className="lead">{paused ? "Recruiters cannot see you until you turn it back on." : "You appear when a job fits your skills and experience."}</p>
      <section className="shared">
        <h2>What approved recruiters see</h2>
        <dl>
          <div><dt>Name</dt><dd>{profile.name}</dd></div>
          <div><dt>Experience</dt><dd>{profile.yearsExperience >= 1 ? `${profile.yearsExperience} years` : "Fresher"}</dd></div>
          {profile.location && <div><dt>City</dt><dd>{profile.location}</dd></div>}
          {shared.map(([method, value]) => <div key={method}><dt>{CONTACT_NAMES[method]}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="hint">They also see the work, projects and skills in your resume.</p>
      </section>
      <div className="form-actions">
        <button type="button" className="secondary" onClick={() => update({ candidate: { profile, paused: !paused } })}>{paused ? "Turn my profile on" : "Pause my profile"}</button>
        {confirming ? (
          <>
            <button type="button" className="secondary danger" onClick={() => { setConfirming(false); update({ candidate: undefined }); }}>Yes, delete it</button>
            <button type="button" className="text-button" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="text-button" onClick={() => setConfirming(true)}>Delete my profile</button>
        )}
      </div>
      <p className="safety"><strong>Never pay for a job.</strong> A real recruiter will not ask you for a fee, a deposit, an OTP or bank details.</p>
    </main>
  );
}
