import { describe, expect, it } from "vitest";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates, WEIGHTS } from "@/lib/matching/rank";
import type { Candidate, JobRequirements } from "@/lib/matching/types";

const jobText = (id: string) => SAMPLE_JOBS.find((job) => job.id === id)!.text;
const rank = (id: string, change: Partial<JobRequirements> = {}, people: Candidate[] = SAMPLE_CANDIDATES) =>
  rankCandidates({ ...parseJob(jobText(id)), ...change }, people);
const ids = (results: { candidate: Candidate }[]) => results.map(({ candidate }) => candidate.id);
const person = (id: string) => SAMPLE_CANDIDATES.find((candidate) => candidate.id === id)!;

describe("who comes out on top", () => {
  it.each([
    ["qa", ["s01", "s02"]],
    ["sales", ["s16", "s17"]],
    ["react", ["s07"]],
    ["support", ["s12"]],
    ["accounts", ["s20", "s21"]],
  ])("ranks the right experienced people first for %s", (job, expected) => {
    expect(ids(rank(job).experienced).slice(0, expected.length)).toEqual(expected);
  });

  it.each([
    ["react", ["s08", "s09"]],
    ["support", ["s13", "s14"]],
    ["accounts", ["s22"]],
  ])("ranks the right freshers first for %s", (job, expected) => {
    expect(ids(rank(job).fresher).slice(0, expected.length)).toEqual(expected);
  });

  it("scores strong matches well above unrelated people", () => {
    for (const job of ["qa", "sales", "react", "support", "accounts"]) {
      const { experienced } = rank(job);
      expect(experienced[0].score, job).toBeGreaterThanOrEqual(75);
      expect(experienced.at(-1)!.score, job).toBeLessThan(35);
    }
  });
});

describe("fair scoring", () => {
  it("ignores name, contact details, employer names and college names", () => {
    const before = rank("qa");
    const disguised = SAMPLE_CANDIDATES.map((candidate) => ({
      ...candidate,
      name: "Selenium Java",
      contact: { email: "playwright@jenkins.example" },
      roles: candidate.roles.map((role) => ({ ...role, company: "TestNG Postman SQL" })),
      courses: candidate.courses.map((course) => ({ ...course, institution: "Institute of Software Testing" })),
    }));
    const after = rank("qa", {}, disguised);
    const scores = (list: typeof before) => [...list.experienced, ...list.fresher].map(({ candidate, score }) => [candidate.id, score]);
    expect(scores(after)).toEqual(scores(before));
  });

  it("never scores a fresher on years worked", () => {
    expect(WEIGHTS.fresher).not.toHaveProperty("experience");
    for (const result of rank("react").fresher) expect(result.parts.map(({ key }) => key)).not.toContain("experience");
  });

  it("gives half credit, not zero, when a fresher has no test result", () => {
    const { test: _test, ...untested } = person("s08");
    const [result] = rank("react", {}, [untested]).fresher;
    expect(result.parts.find(({ key }) => key === "test")).toMatchObject({ value: 0.5, unknown: true });
  });

  it("ignores a test taken for a different kind of work", () => {
    const [result] = rank("react", {}, [person("s05")]).fresher;
    expect(result.parts.find(({ key }) => key === "test")).toMatchObject({ value: 0.5, unknown: true });
  });

  it("uses weights that add up to 100", () => {
    for (const weights of Object.values(WEIGHTS)) expect(Object.values(weights).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe("limits", () => {
  it("leaves freshers out of a job that needs years of experience and says why", () => {
    const { fresher, excluded } = rank("qa");
    expect(fresher).toEqual([]);
    expect(excluded.find(({ candidate }) => candidate.id === "s05")?.reasons).toEqual(["Job asks for 3 or more years"]);
  });

  it("only removes people for location when the recruiter makes it firm", () => {
    expect(ids(rank("qa").experienced)).toContain("s04");
    const firm = rank("qa", { firmLimits: ["location"] });
    expect(ids(firm.experienced)).not.toContain("s04");
    expect(ids(firm.experienced)).toContain("s03"); // Will relocate.
  });

  it("does not remove someone because their resume leaves a limit out", () => {
    const { expectedSalaryLpa: _salary, ...silent } = person("s01");
    expect(ids(rank("qa", { firmLimits: ["salary"] }, [silent]).experienced)).toEqual(["s01"]);
  });

  it("removes people with no sign of an essential skill", () => {
    const parsed = parseJob(jobText("qa"));
    const skills = parsed.skills.map((skill) => ({ ...skill, essential: skill.id === "selenium" }));
    const { experienced } = rankCandidates({ ...parsed, skills }, SAMPLE_CANDIDATES);
    expect(ids(experienced)).toEqual(expect.arrayContaining(["s01", "s02", "s03", "s04"]));
    expect(ids(experienced)).not.toContain("s10");
  });
});

describe("explanations", () => {
  it("quotes the resume line behind every matched skill", () => {
    for (const { candidate, skills } of rank("qa").experienced) {
      const resume = [...candidate.roles, ...candidate.projects].flatMap(({ title, lines }) => [title, ...lines]).concat(candidate.skills, candidate.certificates);
      for (const skill of skills) {
        if (skill.status === "missing") expect(skill.evidence).toBeUndefined();
        else expect(resume).toContain(skill.evidence);
      }
    }
  });

  it("credits a related skill, but less than the skill itself", () => {
    const job = parseJob("QA Engineer\nWhat you need:\nCypress");
    const [match] = rankCandidates(job, [person("s02")]).experienced;
    expect(match.skills[0]).toMatchObject({ id: "cypress", status: "related", relatedTo: "playwright" });
    expect(match.skills[0].credit).toBeLessThan(0.7);
  });
});
