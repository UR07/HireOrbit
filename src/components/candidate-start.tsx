"use client";

import { useEffect, useRef, useState } from "react";
import { wantedJob } from "@/lib/accounts/wanted-job";
import { checkStart, draftOf, keepStart, savedStart, sayDay, sayEarly, startFrom } from "@/lib/start-date";
import { SignIn } from "./sign-in";
import { StartPicker } from "./start-picker";
import { useToday } from "./use-browser";
import { WaitingJobs } from "./waiting-jobs";

const STEPS = ["", "#facts", "#sign-in"] as const;
type Step = (typeof STEPS)[number];

/** Supabase also uses the part after #, so anything unknown is the first step. */
const readStep = (): Step => STEPS.find((step) => step === window.location.hash) ?? "";

/** Each step has its own address, so the phone's back button goes one step back. */
function useStep() {
  const [step, setStep] = useState(readStep);
  useEffect(() => {
    const follow = () => setStep(readStep());
    window.addEventListener("popstate", follow);
    return () => window.removeEventListener("popstate", follow);
  }, []);
  function go(next: Step) {
    window.history.pushState(null, "", next || window.location.pathname);
    setStep(next);
    window.scrollTo(0, 0);
  }
  return [step, go] as const;
}

/** What a new candidate sees before signing in: the day they could start, then the sign in. */
export function CandidateStart() {
  const [step, go] = useStep();
  const [draft, setDraft] = useState(() => draftOf(savedStart() ?? { noticeDays: 30 }));
  const start = startFrom(draft);
  const unfinished = start.noticeDays === undefined || Object.keys(checkStart(draft)).length > 0;
  const [wanted] = useState(wantedJob);
  const today = useToday();
  const title = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    // Screen readers and the keyboard continue from the top of the new step.
    if (!first.current) title.current?.focus({ preventScroll: true });
    first.current = false;
  }, [step]);

  if (step === "") {
    return (
      <main className="split">
        <section className="split-head">
          <h1 ref={title} tabIndex={-1} className="pick-title">You could start on</h1>
          <StartPicker value={draft} onChange={setDraft} />
        </section>
        <section className="split-body">
          <WaitingJobs person={start} />
          <div className="split-foot">
            <p className="quiet">Recruiters see this date beside your name. You can change it any time.</p>
            <button type="button" className="primary" disabled={unfinished} onClick={() => { keepStart(start); go("#facts"); }}>Save my date</button>
            <p className="center"><button type="button" className="text-button" onClick={() => go("#sign-in")}>I already have a profile</button></p>
          </div>
        </section>
      </main>
    );
  }

  const known = step === "#sign-in";
  const kept = savedStart();
  return (
    <main className="split">
      <section className="split-head">
        <h1 ref={title} tabIndex={-1}>{known ? "Welcome back" : wanted ? "Answer with your profile" : "Now add your profile"}</h1>
        {wanted && <p className="lead">For <strong>{wanted.title}</strong> at {wanted.company}.</p>}
        <p className="lead">{known ? "Sign in to open your profile." : "Sign in, then add your resume. It fills in your work, study and skills, and you check every line before anyone sees it."}</p>
        {!known && kept && today && <p>Your date is kept: <strong>{kept.noticeDays ? sayDay(today, kept.noticeDays) : "right away"}</strong>{sayEarly(today, kept) && `, or ${sayEarly(today, kept)}`}.</p>}
      </section>
      <section className="split-body">
        <h2>{known ? "Sign in" : "Sign in to begin"}</h2>
        <SignIn returnTo="/candidate" label="Your email" hint="We send a code to confirm it is yours. Gmail is fine." providers={["linkedin_oidc", "google"]} />
        <p className="quiet">Every recruiter is checked by a person, and you see which company opens your details. It is free.</p>
        <p><button type="button" className="text-button" onClick={() => go("")}>{known ? "I am new here" : "Back"}</button></p>
      </section>
    </main>
  );
}
