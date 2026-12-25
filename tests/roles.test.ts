import { describe, expect, it } from "vitest";
import { JOB_ROLES, type JobKind } from "@/data/job-roles";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import { titleFamily } from "@/lib/matching/vocabulary";
import { describeRole, JOB_TITLES, roleFor, suggestRoles } from "@/lib/roles";
import { parseResume } from "@/lib/resume/parse-resume";

describe("the list of job roles", () => {
  it("has no title twice", () => {
    const titles = JOB_TITLES.map(({ title }) => title.toLowerCase());
    expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([]);
  });

  it.each(JOB_TITLES)("reads back the $title description", ({ title, family, role }) => {
    const [, , must, nice] = role;
    const job = parseJob(describeRole(title, role));
    const ids = (need: string) => job.skills.filter((skill) => skill.need === need).map(({ id }) => id);
    expect(job.title).toBe(title);
    expect(job.family).toBe(family);
    expect(ids("must")).toEqual(expect.arrayContaining(must.split(" ")));
    expect([...ids("nice"), ...ids("must")]).toEqual(expect.arrayContaining(nice.split(" ")));
  });

  it("has a sample person who fits every kind of work", () => {
    const poor = Object.values(JOB_ROLES).flat().filter(({ roles }) => !roles.some((role) => {
      const { experienced, fresher } = rankCandidates(parseJob(describeRole(role[0], role)), SAMPLE_CANDIDATES);
      return [...experienced, ...fresher].some(({ score }) => score >= 60);
    }));
    expect(poor.map(({ group }) => group)).toEqual([]);
  });
});

describe("typing a job role", () => {
  const titles = (text: string, kind: JobKind = "tech") => suggestRoles(text, kind).map(({ title }) => title);

  it("shows every QA title for QA, whichever way it is written", () => {
    expect(titles("QA").slice(0, 3)).toEqual(["QA automation engineer", "QA engineer", "QA lead"]);
    expect(titles("qa")).toEqual(expect.arrayContaining(["QA analyst", "QA tester", "QA manager", "Software QA engineer", "Quality assurance engineer"]));
  });

  it.each<[string, JobKind, string]>([
    ["api tes", "tech", "API tester"],
    ["java", "tech", "Java developer"],
    ["fullstack", "tech", "Full stack developer"],
    ["nodejs", "tech", "Node JS developer"],
    [".net", "tech", ".NET developer"],
    ["sales", "nontech", "Sales executive"],
    ["nurse", "nontech", "Nurse"],
    ["office boy", "nontech", "Office assistant"],
    ["acountant", "nontech", "Accountant"],
    ["acount", "nontech", "Account manager"],
    ["recepcionist", "nontech", "Receptionist"],
    ["senior java dev", "tech", "Senior Java developer"],
    ["hr intern", "nontech", "HR executive intern"],
  ])("puts the right title first for %s", (text, kind, first) => expect(titles(text, kind)[0]).toBe(first));

  it("finds roles by a skill", () => {
    expect(suggestRoles("postman", "tech")[0]).toMatchObject({ note: expect.stringMatching(/^Uses /) });
    expect(titles("tally", "nontech")).toContain("Accountant");
    expect(titles("selenium java")).toContain("SDET");
  });

  it("keeps to the chosen kind, and offers the other only when this one has no such title", () => {
    expect(suggestRoles("engineer", "tech").every(({ kind }) => kind === "tech")).toBe(true);
    expect(suggestRoles("nurse", "tech")[0]).toMatchObject({ title: "Nurse", kind: "nontech", note: "Non tech, Healthcare" });
  });

  it("accepts a title that is not in the list", () => {
    expect(titles("drone pilot")).toEqual([]);
    expect(roleFor("drone  pilot", "nontech")).toMatchObject({ title: "Drone pilot", kind: "nontech" });
    expect(parseJob(roleFor("Manager", "nontech").description).skills).toEqual([]);
  });

  it("starts from the closest role we know", () => {
    expect(roleFor("QA", "tech").note).toBe("Starts from QA automation engineer");
    expect(roleFor("Java developer for payments", "tech")).toMatchObject({ title: "Java developer for payments", note: "Starts from Java developer" });
    expect(parseJob(roleFor("Senior accountant", "nontech").description)).toMatchObject({ title: "Senior accountant", minYears: 5, maxYears: 8 });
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
