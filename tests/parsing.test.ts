import { findCity } from "@/lib/matching/vocabulary";
import { describe, expect, it } from "vitest";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { parseJob, readNotice, readYears } from "@/lib/matching/parse-job";
import { findSkills } from "@/lib/matching/skills";
import { parseResume } from "@/lib/resume/parse-resume";

const job = (id: string) => parseJob(SAMPLE_JOBS.find((sample) => sample.id === id)!.text);
const need = (parsed: ReturnType<typeof parseJob>, id: string) => parsed.skills.find((skill) => skill.id === id)?.need;

describe("reading a job description", () => {
  it("finds the title, limits and skills", () => {
    const qa = job("qa");
    expect(qa).toMatchObject({ title: "QA Automation Engineer", family: "testing", minYears: 3, maxYears: 6, location: "Bengaluru", remote: false, maxSalaryLpa: 18, maxNoticeDays: 30 });
    expect(need(qa, "selenium")).toBe("must");
    expect(need(qa, "playwright")).toBe("nice");
    expect(need(qa, "jmeter")).toBe("nice");
  });

  it("handles non tech and fresher jobs", () => {
    expect(job("support")).toMatchObject({ family: "support", minYears: 0, maxYears: 2, maxSalaryLpa: 4, maxNoticeDays: 15 });
    expect(job("react")).toMatchObject({ family: "engineering", remote: true });
    expect(job("accounts")).toMatchObject({ family: "finance", location: "Ahmedabad", minYears: 1, maxYears: 4 });
    expect(job("sales")).toMatchObject({ family: "sales", location: "Mumbai", minYears: 2, maxYears: 5 });
  });

  it("softens only the sentence that says a skill is a plus", () => {
    const parsed = parseJob("Data Analyst\nYou must know SQL. Tableau is a plus.");
    expect(need(parsed, "sql")).toBe("must");
    expect(need(parsed, "tableau")).toBe("nice");
  });

  it.each([
    ["5+ years", { min: 5 }],
    ["2-4 yrs", { min: 2, max: 4 }],
    ["minimum 3 years", { min: 3 }],
    ["Freshers can apply", { min: 0, max: 1 }],
    ["No mention", { min: 0 }],
  ])("reads years from %s", (text, expected) => expect(readYears(text)).toEqual(expected));

  it.each([
    ["Notice period: 2 months", 60],
    ["30 days notice", 30],
    ["Immediate joiner", 15],
    ["Nothing said", undefined],
  ])("reads notice from %s", (text, expected) => expect(readNotice(text)).toBe(expected));

  it("copes with empty text", () => expect(parseJob("")).toMatchObject({ title: "", skills: [], minYears: 0 }));
});

describe("recognising skills", () => {
  it.each([
    ["JavaScript only", ["javascript"]],
    ["React Native apps", ["react-native"]],
    ["You will excel here", []],
    ["Reports in Excel.", ["excel"]],
    ["C#, C++ and Node.js", ["nodejs", "csharp", "cpp"]],
    ["The sap of a tree", []],
  ])("reads %s", (text, expected) => expect(findSkills(text)).toEqual(expected));
});

describe("reading a resume", () => {
  const today = new Date(2026, 11, 21);
  const resume = `ASHA VARMA
Bengaluru | asha.varma@example.com | +91 98765 43210 | linkedin.com/in/asha-varma-example
QA engineer, open to relocation

WORK EXPERIENCE
QA Automation Engineer, Tidepay Systems
Jan 2024 - Present
• Automated regression testing in Selenium and Java
• Ran tests in Jenkins

Test Engineer | Bluecrate Software | Jul 2022 – Jun 2024
• Tested APIs in Postman

QA Intern | Sandpiper Apps | Jan 2022 to Jun 2022
• Wrote test cases

SKILLS
Selenium, Java, SQL

EDUCATION
B.Tech Computer Science, Eastfield Institute of Management, 2022

Notice period: 30 days`;

  it("extracts the facts used for ranking and contact", () => {
    const person = parseResume(resume, "asha.pdf", "u1", { today });
    expect(person).toMatchObject({
      name: "Asha Varma",
      location: "Bengaluru",
      noticeDays: 30,
      contact: { email: "asha.varma@example.com", phone: "+91 98765 43210", linkedin: "https://www.linkedin.com/in/asha-varma-example" },
    });
    expect(person.roles.map(({ title }) => title)).toEqual(["QA Automation Engineer", "Test Engineer", "QA Intern"]);
    expect(person.roles.map(({ company }) => company)).toEqual(["Tidepay Systems", "Bluecrate Software", "Sandpiper Apps"]);
    expect(person.roles.map(({ internship }) => internship)).toEqual([false, false, true]);
    expect(person.roles[0].lines).toEqual(["Automated regression testing in Selenium and Java", "Ran tests in Jenkins"]);
  });

  it.each([
    ["behind the word LinkedIn", "Asha Varma\nPune | LinkedIn | GitHub", ["https://github.com/asha", "https://in.linkedin.com/in/asha-v/?trk=cv"]],
    ["broken across two lines", "Asha Varma\nwww.linkedin.com/in/asha-\nv (LinkedIn)", []],
    ["cut short in the text but whole in the link", "Asha Varma\nlinkedin.com/in/ash", ["https://www.linkedin.com/in/asha-v"]],
  ])("finds a LinkedIn profile %s", (_, text, links) => {
    expect(parseResume(text, "asha.pdf", "u1", { links }).contact.linkedin).toBe("https://www.linkedin.com/in/asha-v");
  });

  it("does not take a company page for a profile", () => {
    expect(parseResume("Asha Varma\nLinkedIn", "asha.pdf", "u1", { links: ["https://www.linkedin.com/company/tidepay"] }).contact.linkedin).toBeUndefined();
  });

  it("counts overlapping jobs once and leaves internships out", () => {
    // July 2022 to December 2026 is 54 months.
    expect(parseResume(resume, "asha.pdf", "u1", { today }).yearsExperience).toBe(4.5);
  });

  it("does not mix unmarked duties into the next job title", () => {
    const text = "Lee Roy\nPune\nEXPERIENCE\nTest Lead, Oakfield, 2020 - 2022\nRan regression testing\nTest Engineer, Elmfield, 2018 - 2019\nWrote test cases";
    const { roles } = parseResume(text, "lee.docx", "u4", { today });
    expect(roles.map(({ title, lines }) => [title, lines])).toEqual([["Test Lead", ["Ran regression testing"]], ["Test Engineer", ["Wrote test cases"]]]);
  });

  it("joins a duty that wrapped onto a second line", () => {
    const text = "Lee Roy\nPune\nEXPERIENCE\nTest Lead, Oakfield, 2020 - 2022\n• Automated regression testing for a payments product used by\nmany teams in Selenium";
    expect(parseResume(text, "lee.pdf", "u5", { today }).roles[0].lines).toEqual(["Automated regression testing for a payments product used by many teams in Selenium"]);
  });

  it("keeps the college out of the course", () => {
    expect(parseResume(resume, "asha.pdf", "u1", { today }).courses[0]).toEqual({ name: "B.Tech Computer Science, 2022", institution: "Eastfield Institute of Management" });
  });

  it("treats a student with projects as a fresher", () => {
    const person = parseResume("Ravi Kumar\nPune\nPROJECTS\nExpense tracker\n- Built with React and Node.js\nEDUCATION\nBCA 2022 - 2025", "ravi.docx", "u2", { today });
    expect(person.yearsExperience).toBe(0);
    expect(person.projects).toEqual([{ title: "Expense tracker", lines: ["Built with React and Node.js"] }]);
  });

  it("still reads a resume with no headings", () => {
    const person = parseResume("Neha Sen\nTelecaller with 3 years of experience\nMade cold calls and met monthly targets", "neha.txt", "u3", { today });
    expect(person.yearsExperience).toBe(3);
    expect(person.roles[0].lines).toContain("Made cold calls and met monthly targets");
  });
});

describe("cities across India", () => {
  it.each([
    ["Location: Trivandrum", "Thiruvananthapuram"],
    ["Based in Vizag", "Visakhapatnam"],
    ["Guwahati, Assam", "Guwahati"],
    ["Kota, Rajasthan", "Kota"],
    ["Bangalore", "Bengaluru"],
  ])("reads %s", (text, city) => expect(findCity(text)).toBe(city));

  it("does not take a person's name for a city", () => {
    expect(findCity("Anand Kumar\nPune")).toBe("Pune");
    expect(findCity("Srinivas Kota")).toBeUndefined();
  });
});
