"use client";

import { useState } from "react";
import { WEIGHTS_WITH_AI } from "@/lib/matching/rank";

const STEPS = {
  Recruiter: [
    ["Sign in with LinkedIn", "Or use a code sent to your company email. Add your company website and a GSTIN, CIN or LinkedIn company page."],
    ["A person checks you", "A reviewer compares your profile with the company. Until then you can try everything on sample people."],
    ["Choose a role or paste your job", "Type a role or a skill, pick one of the suggestions, or paste your own description. HireOrbit reads the skills, years, city and salary, and you correct anything it got wrong."],
    ["See who fits, and when", "People are listed by fit, on a timeline of when each one can start. Pick your hire by date to see who can really make it. Open a name to read what is met, what is missing and how the score was worked out."],
    ["Contact them in one click", "LinkedIn, Gmail or a phone call, depending on what the person chose to share."],
  ],
  Candidate: [
    ["Say when you could start", "Give your days of notice or your last working day, and say if you could leave sooner. Recruiters see it beside your name, and you can change it any time."],
    ["Sign in", "Use Google, LinkedIn or a code sent to your email. It is free."],
    ["Add your resume", "It is read in your browser and fills in your profile. The file itself is not kept."],
    ["Choose what to share", "Decide whether recruiters can use your LinkedIn, email, phone or WhatsApp."],
    ["Let recruiters find you", "Only approved recruiters who have posted a job can see your profile."],
    ["Stay in control", "See which company opened your details. Report, pause or delete whenever you want."],
  ],
};

const SCORE = {
  "1 year or more": [["Skills", WEIGHTS_WITH_AI.experienced.skills], ["Relevant experience", WEIGHTS_WITH_AI.experienced.experience], ["Similar work", WEIGHTS_WITH_AI.experienced.similarity], ["Location, salary and joining", WEIGHTS_WITH_AI.experienced.practical]],
  Fresher: [["Skills", WEIGHTS_WITH_AI.fresher.skills], ["Projects and internships", WEIGHTS_WITH_AI.fresher.similarity], ["Skills test", WEIGHTS_WITH_AI.fresher.test], ["Location, salary and joining", WEIGHTS_WITH_AI.fresher.practical], ["Course", WEIGHTS_WITH_AI.fresher.course]],
} satisfies Record<string, [string, number][]>;

function Choice<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((option) => <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>)}
    </div>
  );
}

export function Walkthrough() {
  const [side, setSide] = useState<keyof typeof STEPS>("Recruiter");
  const [level, setLevel] = useState<keyof typeof SCORE>("1 year or more");
  return (
    <>
      <Choice label="Show the steps for" options={["Recruiter", "Candidate"]} value={side} onChange={setSide} />
      <ol className="walk" key={side}>
        {STEPS[side].map(([title, text]) => <li key={title}><h2>{title}</h2><p>{text}</p></li>)}
      </ol>
      <section className="score-mix">
        <h2>What the score is made of</h2>
        <p>Freshers and experienced people are scored differently, and ranked in separate lists.</p>
        <Choice label="Show the score for" options={["1 year or more", "Fresher"]} value={level} onChange={setLevel} />
        <ul key={level}>
          {SCORE[level].map(([name, points]) => (
            <li key={name}><span>{name}</span><strong>{points}</strong><i style={{ width: `${points * 2}%` }} /></li>
          ))}
        </ul>
        {level === "Fresher" && <p className="hint">The skills test is not open yet, so for now every fresher gets the same points for it.</p>}
        <p className="hint">Points out of 100, with AI match on. When it is off, named skills count for more and similar work for less. Name, photo, age and gender are never part of the score.</p>
      </section>
    </>
  );
}
