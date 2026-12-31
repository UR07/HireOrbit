import { describe, expect, it } from "vitest";
import { canWait, sayWait } from "@/lib/jobs";
import { findDate } from "@/lib/matching/read-date";
import { parseJob, readJoinBy, withJoinBy } from "@/lib/matching/parse-job";
import { withoutContact } from "@/lib/matching/without-contact";
import { JOB_TITLES, describeRole } from "@/lib/roles";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { parseResume } from "@/lib/resume/parse-resume";

const today = new Date(2027, 0, 1);

describe("the joining date in a job", () => {
  it.each([
    ["Joining by: 2 March 2027", "2027-03-02"],
    ["Join by 2nd March", "2027-03-02"],
    ["Joining date - 02/03/2027", "2027-03-02"],
    ["Date of joining: 2-3-27", "2027-03-02"],
    ["Expected joining on or before 2 March 2027", "2027-03-02"],
    ["Start date: March 2, 2027", "2027-03-02"],
    ["You will start on 15 Feb.", "2027-02-15"],
    ["We need someone who can join us by 20 January", "2027-01-20"],
    ["Needed by 2027-03-02", "2027-03-02"],
    ["Immediate joiners, joining no later than 10 Jan", "2027-01-10"],
  ])("is read from %j", (text, iso) => expect(readJoinBy(`QA Engineer\n${text}\nPune`, today)).toBe(iso));

  it.each([
    "Apply by 5 January 2027", "Interviews on 5 January", "Founded on 5 May 2010", "Notice up to 60 days", "Joining bonus of 2 lakh", "3 to 6 years, up to 18 LPA",
    "Joining by 31 February 2027", "Joining by 45/13/2027", "Join a team of 12", "Joining may be flexible", "Joining bonus: May 2 lakh", "The office opens at 9.30", "We started on 1 March 2020",
  ])("is not read from %j", (text) => expect(readJoinBy(`QA Engineer\n${text}\nPune`, today)).toBeUndefined());

  it("means the nearest such day when it has no year", () => {
    expect(readJoinBy("Joining by 5 January", new Date(2026, 11, 28))).toBe("2027-01-05");
    expect(readJoinBy("Joining by 28 December", new Date(2027, 0, 5))).toBe("2026-12-28");
    expect(readJoinBy("Joining by 29 February", new Date(2027, 11, 1))).toBe("2028-02-29");
  });

  it("does not run on from the line above", () => expect(readJoinBy("Date of joining\n2 March 2027", today)).toBeUndefined());

  it("is not found in any ready made job", () => {
    for (const { text } of SAMPLE_JOBS) expect(readJoinBy(text, today)).toBeUndefined();
    for (const { title } of JOB_TITLES) expect(readJoinBy(describeRole(title), today)).toBeUndefined();
  });
});

describe("putting a picked date into a job", () => {
  const text = "QA Engineer\nPune, 2 to 4 years, up to 9 LPA\nMust have: Selenium, Java";

  it("adds a line that is read back, and changes nothing else about the job", () => {
    const dated = withJoinBy(text, "2027-03-02");
    expect(dated).toBe(`${text}\n\nJoining by: 2 March 2027`);
    expect(withoutContact(dated)).toBe(dated);
    expect(parseJob(dated)).toEqual({ ...parseJob(text), joinBy: "2027-03-02", description: dated });
  });

  it("replaces the date that is there, wherever it stands", () => {
    const dated = `${text}\nJoining by 10 February 2027, on site.\nApply by 5 January 2027`;
    expect(withJoinBy(dated, "2027-03-02")).toBe(`${text}\nJoining by 2 March 2027, on site.\nApply by 5 January 2027`);
    expect(withJoinBy(dated, "2027-02-10")).toBe(dated);
    expect(withJoinBy(withJoinBy(text, "2027-02-10"), "2027-03-02")).toBe(withJoinBy(text, "2027-03-02"));
  });
});

describe("what candidates read", () => {
  it.each([
    ["Joining by 15 February 2027\nNotice up to 90 days", 45, "Joining by 15 February"],
    ["Joining by 1 January 2027", 0, "Joining by 1 January"],
    ["Immediate joiners\nJoining by 10 January 2027", 9, "Joining by 10 January"],
    // A day that has passed says nothing, so the notice counts again.
    ["Joining by 20 December 2026\nNotice up to 30 days", 30, "Can wait 30 days"],
    ["Joining by 20 December 2026", undefined, undefined],
  ])("from %j", (text, days, said) => expect([canWait({ text }, today), sayWait({ text }, today)]).toEqual([days, said]));
});

describe("the last working day in a resume", () => {
  const read = (line: string) => parseResume(`Asha Varma\nBengaluru\n${line}\nSKILLS\nSelenium, Java`, "asha.txt", "c1", { today });

  it.each(["Last working day: 14 Feb 2027", "LWD 14/02/2027", "Serving notice period till 14 February", "Notice ends on 14 Feb 2027", "Currently on notice, last working date is 14-02-2027"])("is read from %j", (line) => {
    expect(read(line)).toMatchObject({ lastDay: "2027-02-14", noticeDays: 45 });
  });

  it("is left out when there is none, and days of notice still work", () => {
    expect(read("Notice period: 60 days")).toMatchObject({ noticeDays: 60 });
    expect(read("Notice period: 60 days").lastDay).toBeUndefined();
    expect(read("Worked from 14 Feb 2024")).not.toHaveProperty("lastDay");
  });
});

it("stays fast on a text that was made to be slow", () => {
  const began = performance.now();
  for (const hostile of [`Joining${" ".repeat(19000)}x 2 March`, "joining on ".repeat(1700) + "x 2 March", "1 ".repeat(9500) + "May", `Join by 2${" ".repeat(19000)}Marc`, "2 March ".repeat(2400)]) {
    expect(readJoinBy(hostile, today)).toBeUndefined();
    parseResume(hostile, "x.txt", "c1", { today });
  }
  expect(performance.now() - began).toBeLessThan(1500);
});

it("finds a date only right after its label", () => {
  expect(findDate("paid 3 March, due 4 March", /due\s*$/, today)).toMatchObject({ iso: "2027-03-04", from: 18, to: 25 });
  expect(findDate("due on 4 March", /due\s*$/, today)).toBeUndefined();
});
