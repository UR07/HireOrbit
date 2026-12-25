"use client";

import { useState, type CSSProperties } from "react";
import { BLUE, Light } from "./light";

type Field = { skills: string[]; people: string[] };

// Invented people, only for this picture. Each one is written as the positions of their skills, so "02" has the first and third.
const FIELDS: Record<string, Field> = {
  Testing: { skills: ["Selenium", "Java", "API testing", "Manual testing", "Fresher"], people: ["012", "34", "02", "14", "01", "23", "034", "12", "3"] },
  Development: { skills: ["React", "Python", "Java", "Node.js", "AWS", "Fresher"], people: ["03", "14", "035", "24", "0", "125", "034", "24", "15"] },
  Analytics: { skills: ["SQL", "Excel", "Power BI", "Python", "Tableau", "Fresher"], people: ["012", "15", "034", "01", "023", "1", "015", "124", "035"] },
  Sales: { skills: ["Lead generation", "Cold calling", "B2B sales", "CRM tools", "Fresher"], people: ["01", "23", "14", "0123", "1", "02", "04", "13", "23"] },
  HR: { skills: ["Recruitment", "Payroll", "Employee onboarding", "Excel", "Fresher"], people: ["02", "13", "04", "023", "13", "0", "234", "012", "04"] },
};

/** Pick what a job needs and the people who have it move to the inner orbit. */
export function MatchOrbit() {
  const [field, setField] = useState("Testing");
  const [wanted, setWanted] = useState(["Selenium"]);
  const { skills, people } = FIELDS[field];
  const fits = people.map((has) => wanted.every((skill) => has.includes(String(skills.indexOf(skill)))));
  const count = wanted.length ? fits.filter(Boolean).length : 0;
  const toggle = (skill: string) => setWanted((now) => (now.includes(skill) ? now.filter((other) => other !== skill) : [...now, skill]));

  function choose(name: string) {
    setField(name);
    setWanted([FIELDS[name].skills[0]]);
  }

  return (
    <section className="orbit" aria-label="Try how matching works">
      <div className="orbit-picture">
        <Light {...BLUE} />
        <svg viewBox="-200 -200 400 400" aria-hidden="true">
          <circle r="92" className="ring" />
          <circle r="160" className="ring" />
          <g className="orbit-turn">
            {people.map((_, index) => (
              <g key={index} className="person" data-fits={wanted.length > 0 && fits[index]} style={{ "--angle": `${(index * 360) / people.length}deg` } as CSSProperties}>
                <circle cy="-15" r="8" />
                <path d="M-19-15C-14-7-7-4 0-4S14-7 19-15C18-4 9 2 0 2S-18-4-19-15Z" />
              </g>
            ))}
          </g>
          <text className="orbit-count" y="12">{count}</text>
          <text className="orbit-label" y="36">{count === 1 ? "person fits" : "people fit"}</text>
        </svg>
      </div>
      <p className="orbit-ask">What does your job need?</p>
      <div className="fields" role="group" aria-label="Kind of work">
        {Object.keys(FIELDS).map((name) => <button key={name} type="button" aria-pressed={name === field} onClick={() => choose(name)}>{name}</button>)}
      </div>
      <div className="chips" role="group" aria-label="Skills">
        {skills.map((skill) => <button key={skill} type="button" aria-pressed={wanted.includes(skill)} onClick={() => toggle(skill)}>{skill}</button>)}
      </div>
      <p className="hint" role="status">{wanted.length ? `${count} of ${people.length} sample people fit ${wanted.join(" and ")}.` : "Pick a skill to pull the right people in."}</p>
    </section>
  );
}
