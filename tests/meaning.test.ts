import { beforeAll, describe, expect, it } from "vitest";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import type { ReadLine } from "@/lib/ai/gte-small";
import { compareMeaning, jobLines, personLines } from "@/lib/matching/meaning";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates, toScorable, WEIGHTS_WITH_AI } from "@/lib/matching/rank";
import type { Candidate, MatchResult } from "@/lib/matching/types";
import { loadFromDisk } from "./load-model";

const usual = SAMPLE_CANDIDATES.map(toScorable);
const vectors = new Map<string, Float32Array>();
let read: ReadLine;

async function rank(text: string, people: Candidate[]) {
  for (const line of [...jobLines(text), ...[...usual, ...people].flatMap(personLines)]) {
    if (!vectors.has(line)) vectors.set(line, await read(line));
  }
  return rankCandidates(parseJob(text), people, compareMeaning(text, usual, vectors));
}

const warehouseJob = "Warehouse Supervisor\nManage inventory and stock counts\nSupervise picking, packing and dispatch\nPlan shifts for warehouse staff";
const godownKeeper: Candidate = {
  id: "reworded", source: "upload", name: "Sample Person", yearsExperience: 4, projects: [], skills: [], courses: [], certificates: [], contact: {},
  roles: [{ title: "Godown In charge", years: 4, internship: false, lines: ["Kept count of 9000 items and explained every mismatch", "Made sure trucks were loaded with the right cartons on time"] }],
};

beforeAll(async () => { read = await loadFromDisk(); });

describe("what the AI reads", () => {
  it("leaves out headings, pay, city and joining time", () => {
    expect(jobLines(SAMPLE_JOBS.find(({ id }) => id === "accounts")!.text)).toEqual([
      "Accounts Executive", "Keep the books in Tally and close each month", "Prepare GST and TDS returns", "Complete bank reconciliation every week",
      "Process vendor payments and invoicing", "1 to 4 years of experience in accounting", "Tally, GST and Excel", "SAP",
    ]);
  });

  it("never reads names, employers, colleges or contact details", () => {
    const person: Candidate = {
      ...godownKeeper,
      name: "Private Name",
      contact: { email: "me@private.example" },
      courses: [{ name: "B.Com", institution: "Private College" }],
      roles: [{ title: "Clerk", company: "Private Employer", years: 1, internship: false, lines: ["Mail me at me@private.example or 98765 43210"] }],
    };
    expect(personLines(toScorable(person))).toEqual(["Clerk", "Mail me at [email] or [phone]"]);
  });

  it("copes with a job that describes no work", async () => {
    expect((await rank("5 years of experience", [godownKeeper])).experienced).toHaveLength(1);
  });
});

describe("ranking with AI", () => {
  it("uses weights that add up to 100", () => {
    for (const weights of Object.values(WEIGHTS_WITH_AI)) expect(Object.values(weights).reduce((sum, weight) => sum + weight, 0)).toBe(100);
  });

  it("finds someone who describes the same work in other words", async () => {
    const people = [...SAMPLE_CANDIDATES, godownKeeper];
    const reworded = (list: MatchResult[]) => list.find(({ candidate }) => candidate.id === "reworded")!;
    const withAi = (await rank(warehouseJob, people)).experienced;
    // The page tucks scores under 40 away as weaker matches.
    expect(reworded(rankCandidates(parseJob(warehouseJob), people).experienced).score).toBeLessThan(40);
    expect(reworded(withAi).score).toBeGreaterThanOrEqual(40);
    expect(withAi.indexOf(reworded(withAi))).toBeLessThan(3);
    expect(reworded(withAi).similarLine).toBeDefined();
  });

  it("gives a person the same score whoever else is in the list", async () => {
    const alone = (await rank(warehouseJob, [godownKeeper])).experienced[0].score;
    const inCrowd = (await rank(warehouseJob, [godownKeeper, ...SAMPLE_CANDIDATES])).experienced.find(({ candidate }) => candidate.id === "reworded")!.score;
    expect(inCrowd).toBe(alone);
  });

  it.each([["qa", "s01"], ["sales", "s16"], ["react", "s07"], ["support", "s12"], ["accounts", "s20"]])("still puts the clearest match first for %s", async (job, expected) => {
    const { experienced } = await rank(SAMPLE_JOBS.find(({ id }) => id === job)!.text, SAMPLE_CANDIDATES);
    expect(experienced[0].candidate.id).toBe(expected);
    expect(experienced.at(-1)!.score).toBeLessThan(35);
  });
});
