import type { ScorableCandidate } from "./types";
import { findCity } from "./vocabulary";
import { withoutContact } from "./without-contact";

/** A line of text and what it means, as a vector of length 1. */
export type Vectors = ReadonlyMap<string, Float32Array>;

export type Meaning = {
  /** 0 is no closer to the job than most people are, and 1 is a close fit. */
  value: number;
  /** The same for each role, in resume order. */
  roles: number[];
  /** The line of work closest to the job. */
  line?: string;
};

/** Long lines are cut, because the model reads about this much of a line. */
const LINE_LENGTH = 400;
const MAX_JOB_LINES = 30;

const tidy = (line: string) => withoutContact(line).replace(/\s+/g, " ").trim().slice(0, LINE_LENGTH);
const YEARS = /\b\d+\s*(?:\+|or more|(?:to|[-–—])\s*\d+)?\s*(?:years?|yrs?)\b/i;
const CONDITIONS = /\b(?:salary|lpa|ctc|lakhs?|lacs?|notice period|immediate joiners?|freshers?|hybrid|work from home|years of experience)\b/i;

/** The lines of a job that describe the work. Headings, pay, city and joining time have their own checks. */
export function jobLines(description: string): string[] {
  const lines = description.split(/\n|(?<=[.;!?])\s+/).map((line) => tidy(line.replace(/^[\s•·▪●*\-–—]+/, "")));
  const work = lines.filter((line) => {
    if (!/\p{L}{2}/u.test(line) || line.endsWith(":")) return false;
    // "3 years of experience in software testing" still says what the work is.
    if (YEARS.test(line) || CONDITIONS.test(line)) return /\bexperience (?:in|with|as)\b/i.test(line);
    return !(findCity(line) && line.split(" ").length <= 4);
  });
  return [...new Set(work)].slice(0, MAX_JOB_LINES);
}

const workLines = ({ title, lines }: { title: string; lines: string[] }) => [title, ...lines].map(tidy).filter(Boolean);

/** Names, employers, colleges and contact details are never read. */
export function personLines({ roles, projects, skills }: Pick<ScorableCandidate, "roles" | "projects" | "skills">): string[] {
  return [...new Set([...[...roles, ...projects].flatMap(workLines), ...skills.map(tidy).filter(Boolean)])];
}

const closeness = (a: Float32Array, b: Float32Array) => a.reduce((sum, value, index) => sum + value * b[index], 0);

/** For each line of the job, how close the nearest of these lines is. The result is the average. */
function closest(job: string[], lines: string[], vectors: Vectors): number {
  if (!lines.length) return 0;
  const has = lines.map((line) => vectors.get(line)!);
  return job.reduce((sum, wanted) => sum + Math.max(...has.map((vector) => closeness(vectors.get(wanted)!, vector))), 0) / job.length;
}

/** How far above the usual person a close fit scores. Set on the first jobs in evaluation/cases.ts. */
const CLOSE_FIT = 0.08;

/**
 * Compares people with a job by meaning. `usual` is a fixed, mixed group of people. Scores are
 * measured against them, so a score does not depend on who else is in the list.
 */
export function compareMeaning(description: string, usual: ScorableCandidate[], vectors: Vectors): (person: ScorableCandidate) => Meaning {
  const job = jobLines(description);
  if (!job.length) return ({ roles }) => ({ value: 0, roles: roles.map(() => 0) });
  const others = usual.map((person) => closest(job, personLines(person), vectors)).sort((a, b) => a - b);
  const middle = others[Math.floor(others.length / 2)] ?? 0;
  const scale = (raw: number) => Math.min(1, Math.max(0, (raw - middle) / CLOSE_FIT));

  return (person) => {
    const lines = [...new Set([...person.roles, ...person.projects].flatMap(({ lines }) => lines.map(tidy).filter(Boolean)))];
    const scored = lines.map((line) => ({ line, raw: closest(job, [line], vectors) })).sort((a, b) => b.raw - a.raw);
    return {
      value: scale(closest(job, personLines(person), vectors)),
      roles: person.roles.map((role) => scale(closest(job, workLines(role), vectors))),
      line: scored[0]?.line,
    };
  };
}
