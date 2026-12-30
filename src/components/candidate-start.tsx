"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { coloursOf, describeLight, FIRST_LIGHT, keepAura, savedAura, WORD_COUNT, type Aura } from "@/lib/aura";
import { wantedJob } from "@/lib/accounts/wanted-job";
import { Backlight } from "./light";
import { LightField, WordPicker } from "./light-field";
import { SignIn } from "./sign-in";

const STEPS = ["", "#words", "#facts", "#sign-in"] as const;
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

/** What a new candidate sees before signing in: a light, three words, then the plain facts. */
export function CandidateStart() {
  const [step, go] = useStep();
  const [{ light = FIRST_LIGHT, words }, setAura] = useState<Aura>(savedAura);
  const [wanted] = useState(wantedJob);
  const title = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    // Screen readers and the keyboard continue from the top of the new step.
    if (!first.current) title.current?.focus({ preventScroll: true });
    first.current = false;
  }, [step]);

  if (step === "") {
    return (
      <main className="stage">
        <div className="step">
          <h1 ref={title} tabIndex={-1}>Where do you feel like yourself?</h1>
          <LightField light={light} onChange={(next) => setAura({ light: next, words })} />
          <p className="step-says" role="status">{describeLight(light)}</p>
          <button type="button" className="primary" onClick={() => { keepAura({ light, words }); go("#words"); }}>This is my light</button>
          <p className="step-more"><button type="button" className="text-button" onClick={() => go("#sign-in")}>I already have a profile</button></p>
        </div>
      </main>
    );
  }

  if (step === "#words") {
    const left = WORD_COUNT - words.length;
    return (
      <main className="stage">
        <div className="step step-words">
          <Backlight light={light} tints />
          <h1 ref={title} tabIndex={-1}>Three words people use for you</h1>
          <WordPicker words={words} onChange={(next) => setAura({ light, words: next })} />
          <button type="button" className="primary" disabled={left > 0} onClick={() => { keepAura({ light, words }); go("#facts"); }}>{left > 0 ? `Pick ${left} more` : "Keep these three"}</button>
          <p className="step-more">
            <button type="button" className="text-button" onClick={() => go("")}>Back</button>
            <button type="button" className="text-button" onClick={() => { keepAura({ light, words: [] }); setAura({ light, words: [] }); go("#facts"); }}>Skip the words</button>
          </p>
        </div>
      </main>
    );
  }

  const known = step === "#sign-in";
  return (
    <main className="stage stage-tinted" style={{ "--tint": coloursOf(light).wash } as CSSProperties}>
      <div className="step step-facts">
        <Backlight light={light} />
        <h1 ref={title} tabIndex={-1}>{known ? "Welcome back." : wanted ? "Answer with your profile." : "Now the plain facts."}</h1>
        {wanted && <p className="lead">For <strong>{wanted.title}</strong> at {wanted.company}.</p>}
        <p className="lead">{known ? "Sign in to open your profile." : "Sign in, then add your resume. It fills in your work, study and skills, and you check every line before anyone sees it."}</p>
        <SignIn returnTo="/candidate" label="Your email" hint="We send a code to confirm it is yours. Gmail is fine." providers={["linkedin_oidc", "google"]} />
        <p className="step-says">Every recruiter is checked by a person, and you see which company opens your details.</p>
        <p className="step-more"><button type="button" className="text-button" onClick={() => go(known ? "" : "#words")}>{known ? "I am new here" : "Back"}</button></p>
      </div>
    </main>
  );
}
