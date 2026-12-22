"use client";

import { useState, type CSSProperties } from "react";

// Invented people, only for this picture.
const PEOPLE = [
  ["Selenium", "Java", "API testing"],
  ["Manual testing", "Fresher"],
  ["Selenium", "API testing"],
  ["Java", "Fresher"],
  ["Selenium", "Java"],
  ["Manual testing", "API testing"],
  ["Selenium", "Manual testing", "Fresher"],
  ["Java", "API testing"],
  ["Manual testing"],
];
const SKILLS = ["Selenium", "Java", "API testing", "Manual testing", "Fresher"];

/** Pick what a job needs and the people who have it move to the inner orbit. */
export function MatchOrbit() {
  const [wanted, setWanted] = useState(["Selenium"]);
  const fits = PEOPLE.map((skills) => wanted.every((skill) => skills.includes(skill)));
  const count = wanted.length ? fits.filter(Boolean).length : 0;
  const toggle = (skill: string) => setWanted((now) => (now.includes(skill) ? now.filter((other) => other !== skill) : [...now, skill]));

  return (
    <section className="orbit" aria-label="Try how matching works">
      <svg viewBox="-200 -200 400 400" aria-hidden="true">
        <circle r="92" className="ring ring-near" />
        <circle r="160" className="ring" />
        <g className="orbit-turn">
          {PEOPLE.map((_, index) => (
            <g key={index} className="person" data-fits={wanted.length > 0 && fits[index]} style={{ "--angle": `${(index * 360) / PEOPLE.length}deg` } as CSSProperties}>
              <circle cy="-15" r="8" />
              <path d="M-19-15C-14-7-7-4 0-4S14-7 19-15C18-4 9 2 0 2S-18-4-19-15Z" />
            </g>
          ))}
        </g>
        <text className="orbit-count" y="12">{count}</text>
        <text className="orbit-label" y="36">{count === 1 ? "person fits" : "people fit"}</text>
      </svg>
      <p className="orbit-ask">What does your job need?</p>
      <div className="chips">
        {SKILLS.map((skill) => <button key={skill} type="button" aria-pressed={wanted.includes(skill)} onClick={() => toggle(skill)}>{skill}</button>)}
      </div>
      <p className="hint" role="status">{wanted.length ? `${count} of ${PEOPLE.length} sample people fit ${wanted.join(" and ")}.` : "Pick a skill to pull the right people in."}</p>
    </section>
  );
}
