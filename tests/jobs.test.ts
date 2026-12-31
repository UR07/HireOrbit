import { afterEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { blocksOf, canWait, factLine, factsOf, jobPosting, openJob, openJobs, sayWait, searchJobs, type PublicJob } from "@/lib/jobs";

const ID = "11111111-1111-4111-8111-111111111111";
const job = (change: Partial<PublicJob> = {}): PublicJob => ({ id: ID, title: "QA Automation Engineer", text: SAMPLE_JOBS[0].text, company: "Tidepay", website: "tidepay.example", forClient: false, postedAt: "2026-12-30T00:00:00Z", openUntil: "2027-02-28T00:00:00Z", ...change });

function answerWith(body: unknown, status = 200) {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "key");
  const fetched = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetched);
  return fetched;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("loading public jobs", () => {
  it("hides contact details and leaves out jobs that ask for money", async () => {
    answerWith([job({ text: "Call 98765 43210 or hr@tidepay.example" }), job({ text: "Pay a registration fee of Rs 500" })]);
    expect((await openJobs()).map(({ text }) => text)).toEqual(["Call [phone] or [email]"]);
  });

  it("shows no jobs before the database update has been run, but does not hide a real failure", async () => {
    answerWith({ code: "PGRST202" }, 404);
    expect(await openJobs()).toEqual([]);
    answerWith({ code: "XX000" }, 500);
    await expect(openJobs()).rejects.toThrow(/500/);
  });

  it("does not ask the database about an address that is not a job", async () => {
    const fetched = answerWith(job());
    expect(await openJob("nope")).toBeUndefined();
    expect(fetched).not.toHaveBeenCalled();
    expect((await openJob(ID))?.title).toBe("QA Automation Engineer");
  });
});

describe("what a job page says", () => {
  it.each([
    [0, "Bengaluru · 3 to 6 years · Up to 18 LPA"],
    [2, "Mumbai · 2 to 5 years · Up to 9 LPA"],
    [3, "Pune or remote · 0 to 2 years · Up to 7 LPA"],
  ])("reads the facts of sample job %i", (index, line) => expect(factLine(job({ text: SAMPLE_JOBS[index].text }))).toBe(line));

  it("does not take company boasts for experience or salary", () => {
    expect(factsOf({ title: "Sales Executive", text: "We are 10 years old.\nUsed by 5 lakh people.\nWork in Pune." })).toEqual({ city: "Pune", remote: false, experience: undefined, salary: undefined });
  });

  it("splits the text into headings and lines without repeating the title", () => {
    expect(blocksOf({ title: "Tester", text: "Tester\nPune\n\nWhat you need:\nSelenium\nJava" })).toEqual([{ lines: ["Pune"] }, { heading: "What you need" }, { lines: ["Selenium", "Java"] }]);
  });

  it("finds jobs that hold every word", () => {
    const jobs = [job(), job({ id: "2", title: "Accountant", text: "Tally in Pune" })];
    expect(searchJobs(jobs, "pune TALLY").map(({ id }) => id)).toEqual(["2"]);
    expect(searchJobs(jobs, "")).toHaveLength(2);
  });
});

describe("the data for Google", () => {
  it("names the company and the city, and escapes the text", () => {
    const posting = jobPosting(job({ text: "Pune\n<script>" }))!;
    expect(posting).toMatchObject({ hiringOrganization: { name: "Tidepay" }, jobLocation: { address: { addressLocality: "Pune", addressCountry: "IN" } }, validThrough: "2027-02-28T00:00:00Z" });
    expect(posting.description).toBe("<p>Pune</p><p>&lt;script&gt;</p>");
  });

  it("does not name an agency as the employer", () => expect(jobPosting(job({ forClient: true }))!.hiringOrganization).toEqual({ "@type": "Organization", name: "confidential" }));

  it("calls only a fully remote job remote, and skips a job with no place", () => {
    expect(jobPosting(job({ text: "Fully remote" }))).toMatchObject({ jobLocationType: "TELECOMMUTE" });
    expect(jobPosting(job({ text: "Pune or remote" }))).not.toHaveProperty("jobLocationType");
    expect(jobPosting(job({ text: "Selenium" }))).toBeUndefined();
  });
});

describe("how long a job can wait", () => {
  it.each([
    ["Notice up to 60 days", 60, "Can wait 60 days"],
    ["Notice period: 2 months", 60, "Can wait 60 days"],
    ["Immediate joiners only", 0, "Needs someone at once"],
    ["Pune, 1 to 3 years", undefined, undefined],
  ])("%s", (text, days, said) => {
    expect(canWait({ text })).toBe(days);
    expect(sayWait({ text })).toBe(said);
  });
});
