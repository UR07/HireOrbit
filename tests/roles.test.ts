import { describe, expect, it } from "vitest";
import { describeRole, JOB_ROLES } from "@/data/job-roles";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import { titleFamily } from "@/lib/matching/vocabulary";
import { parseResume } from "@/lib/resume/parse-resume";

const ROLES = Object.values(JOB_ROLES).flat().flatMap(({ roles }) => roles);

describe("the list of job roles", () => {
  it("has no role twice", () => {
    expect(new Set(ROLES.map(([title]) => title)).size).toBe(ROLES.length);
  });

  it.each(ROLES)("reads back the %s description", (...role) => {
    const [title, , must, nice] = role;
    const job = parseJob(describeRole(role as (typeof ROLES)[number]));
    const ids = (need: string) => job.skills.filter((skill) => skill.need === need).map(({ id }) => id);
    expect(job.title).toBe(title);
    expect(job.family).toBeDefined();
    expect(ids("must")).toEqual(expect.arrayContaining(must.split(" ")));
    expect([...ids("nice"), ...ids("must")]).toEqual(expect.arrayContaining(nice.split(" ")));
  });

  it("has a sample person who fits every kind of work", () => {
    const poor = Object.values(JOB_ROLES).flat().filter(({ roles }) => !roles.some((role) => {
      const { experienced, fresher } = rankCandidates(parseJob(describeRole(role)), SAMPLE_CANDIDATES);
      return [...experienced, ...fresher].some(({ score }) => score >= 60);
    }));
    expect(poor.map(({ group }) => group)).toEqual([]);
  });
});

describe("words that name an industry and not a job", () => {
  it.each([
    ["Java Developer (Banking)", "engineering"],
    ["Software Engineer, Logistics", "engineering"],
    ["IT Operations Engineer", "engineering"],
    ["Device Driver Developer", "engineering"],
    ["Site Reliability Engineer", "engineering"],
    ["Data Warehouse Engineer", "engineering"],
    ["Payroll Software Developer", "engineering"],
    ["Assistant Manager Operations", "operations"],
    ["State Bank of India", undefined],
    ["Apollo Hospital", undefined],
    ["Delhi Public School", undefined],
    ["Thomas Cook", undefined],
    ["B.E. Mechanical Engineering", undefined],
  ])("reads the title %s", (title, family) => expect(titleFamily(title)).toBe(family));

  const skillsIn = (text: string) => parseJob(text).skills.map(({ id }) => id);

  it("does not ask for a skill because of what the company does", () => {
    expect(skillsIn("QA Automation Engineer\nWe are a logistics company with 20 warehouses.\nSelenium and Java")).not.toContain("logistics");
    expect(skillsIn("Backend Developer\nBuild our hospital platform for nursing staff and pharmacy teams.\nNode.js")).toEqual(["nodejs"]);
  });

  it("still asks for it when the job lists it, or is that kind of job", () => {
    expect(skillsIn("Sales Executive\nWhat you need:\nLead generation\nKnowledge of inventory management")).toContain("inventory");
    expect(skillsIn("Logistics Executive\nYou will plan freight and shipments for our customers across the south of India.")).toContain("logistics");
  });

  it("keeps the employer out of the job title on a resume", () => {
    const text = "Asha Rao\nasha@example.com\n\nExperience\nState Bank of India, Relationship Manager\nJan 2021 - Dec 2023\nHelped customers open accounts";
    const [role] = parseResume(text, "asha.txt", "u1").roles;
    expect(role.title).toBe("Relationship Manager");
    expect(role.company).toBe("State Bank of India");
  });
});
