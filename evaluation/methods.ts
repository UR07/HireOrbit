import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import type { Candidate } from "@/lib/matching/types";
import { CASES, type Case } from "./cases";
import type { Method } from "./measure";

export type Vectors = Record<string, number[]>;

/** Reads the file that embed.mjs writes, with every vector at length 1. */
export function readVectors(saved: Record<string, string>): Vectors {
  return Object.fromEntries(
    Object.entries(saved).map(([text, packed]) => {
      const values = [...new Int8Array(Uint8Array.from(Buffer.from(packed, "base64")).buffer)];
      const length = Math.hypot(...values);
      return [text, values.map((value) => value / length)];
    }),
  );
}

const everyone = CASES.flatMap(({ people }) => people);
const pool = (test: Case) => everyone.filter(({ yearsExperience }) => (yearsExperience < 1) === (test.track === "fresher"));

/** Lines about years say nothing about the work, so the AI does not compare them. */
export const jobLines = (test: Case) =>
  test.text.split("\n").filter((line) => !/\byears?\b.*\bexperience\b|^freshers\b/i.test(line) || /\bin [a-z0-9]/i.test(line));

/** Only what the ranking may see: no name, contact detail, employer or college. */
export const personLines = ({ roles, projects, skills }: Candidate) => [
  ...[...roles, ...projects].flatMap(({ title, lines }) => [title, ...lines]),
  ...skills,
];

export const allTexts = () => [...new Set([...CASES.flatMap(jobLines), ...everyone.flatMap(personLines)])];

/** The rule based matching that HireOrbit uses now. */
export const today: Method = (test) => {
  const ranked = rankCandidates(parseJob(test.text), everyone);
  return new Map(ranked[test.track].map(({ candidate, score }) => [candidate.id, score]));
};

const dot = (a: number[], b: number[]) => a.reduce((sum, value, index) => sum + value * b[index], 0);

/** For each line of the job, the closest line of the resume. The score is the average of those. */
export const byMeaning = (vectors: Vectors): Method => (test) => {
  const wanted = jobLines(test).map((line) => vectors[line]);
  return new Map(
    pool(test).map((person) => {
      const has = personLines(person).map((line) => vectors[line]);
      return [person.id, wanted.reduce((sum, line) => sum + Math.max(...has.map((other) => dot(line, other))), 0) / wanted.length];
    }),
  );
};

/** Models differ in what they call close, so 0 is the middle person for this job and 1 is the closest. */
function spread(scores: Map<string, number>): Map<string, number> {
  const sorted = [...scores.values()].sort((a, b) => a - b);
  const middle = sorted[Math.floor(sorted.length / 2)];
  const top = sorted[sorted.length - 1];
  return new Map([...scores].map(([id, score]) => [id, Math.max(0, (score - middle) / (top - middle || 1))]));
}

/** Today's score with a share of it decided by meaning. */
export const together = (vectors: Vectors, share: number): Method => (test) => {
  const meaning = spread(byMeaning(vectors)(test));
  return new Map([...today(test)].map(([id, score]) => [id, (1 - share) * score + share * 100 * (meaning.get(id) ?? 0)]));
};
