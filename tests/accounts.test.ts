import { describe, expect, it } from "vitest";
import { buildProfile, checkCandidate, detailsFrom, fromStored, toStored } from "@/lib/accounts/candidate-profile";
import { callLink, gmailLink, mailLink, whatsappLink, writeOutreach } from "@/lib/accounts/contact-links";
import { checkRecruiter, findFeeRequest, isCin, isGstin, type RecruiterDetails } from "@/lib/accounts/recruiter-checks";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import { parseResume } from "@/lib/resume/parse-resume";

const recruiter: RecruiterDetails = {
  name: "Leela Menon", jobTitle: "HR Manager", company: "Tidepay Systems", website: "https://www.tidepay.example/careers", workEmail: "leela@tidepay.example", linkedin: "",
  hiringFor: "own", proofKind: "gstin", proof: "27AAPFU0939F1ZV",
};

describe("recruiter checks", () => {
  it("accepts a work email at the company website", () => {
    expect(checkRecruiter(recruiter)).toEqual({});
    expect(checkRecruiter({ ...recruiter, workEmail: "leela@hr.tidepay.example" })).toEqual({});
  });

  it.each(["leela@gmail.com", "Leela@Yahoo.co.in", "x@mailinator.com"])("refuses the personal address %s", (workEmail) => {
    expect(checkRecruiter({ ...recruiter, workEmail }).workEmail).toMatch(/official company email/);
  });

  it.each(["leela@other.example", "leela@tidepay.example.scam.example", "leela@nottidepay.example"])("refuses %s because it is another domain", (workEmail) => {
    expect(checkRecruiter({ ...recruiter, workEmail }).workEmail).toMatch(/does not belong/);
  });

  it.each(["", "leela", "a@b@tidepay.example", "leela@tidepay"])("refuses the incomplete email %j", (workEmail) => {
    expect(checkRecruiter({ ...recruiter, workEmail }).workEmail).toMatch(/full work email/);
  });

  it("needs a profile link from people who sign in with LinkedIn", () => {
    expect(checkRecruiter(recruiter, true).linkedin).toMatch(/profile link/);
    expect(checkRecruiter({ ...recruiter, linkedin: "linkedin.com/in/leela" }, true)).toEqual({});
  });

  it("refuses free pages as a company website", () => {
    expect(checkRecruiter({ ...recruiter, website: "tidepay.wordpress.com" }).website).toMatch(/own website/);
    expect(checkRecruiter({ ...recruiter, website: "javascript:alert(1)" }).website).toBeTruthy();
  });

  it("checks registration numbers", () => {
    expect(isGstin("27aapfu0939f1zv")).toBe(true);
    expect(isGstin("27AAPFU0939F1ZA")).toBe(false);
    expect(isCin("U72200KA2015PTC123456")).toBe(true);
    expect(isCin("U72200KA2015")).toBe(false);
    expect(checkRecruiter({ ...recruiter, proofKind: "linkedin", proof: "linkedin.com/in/leela" }).proof).toBeTruthy();
    expect(checkRecruiter({ ...recruiter, proofKind: "linkedin", proof: "https://www.linkedin.com/company/tidepay/" })).toEqual({});
  });
});

describe("requests for money in a job post", () => {
  it.each(["Pay a refundable security deposit before joining", "Registration fee applies", "Transfer Rs. 2000 to confirm your seat"])("finds it in %j", (text) => {
    expect(findFeeRequest(text)).toBeTruthy();
  });

  it.each(["We never ask for a registration fee", "No security deposit", "Collect loan fees and reconcile deposits", "Salary up to Rs. 12 LPA"])("allows %j", (text) => {
    expect(findFeeRequest(text)).toBeUndefined();
  });

  it("is not fooled by an honest line before the request", () => {
    expect(findFeeRequest("No bond. Training fee of 5000 is due on day one")).toBe("Training fee");
  });
});

describe("candidate profile", () => {
  const resume = parseResume("Asha Varma\nBengaluru | asha@example.com | +91 98765 43210\nSKILLS\nSelenium, Java", "asha.pdf", "c1");
  const details = { ...detailsFrom(resume), agreed: true };

  it("fills the form from the resume and shares only email at first", () => {
    expect(details).toMatchObject({ name: "Asha Varma", email: "asha@example.com", location: "Bengaluru" });
    expect(checkCandidate(details)).toEqual({});
    expect(buildProfile(resume, details).contact).toEqual({ email: "asha@example.com" });
  });

  it("removes contact details the resume repeats in its text", () => {
    const loose = parseResume("Asha Varma\nJava tester, asha@example.com, +91 98765 43210, linkedin.com/in/asha-v\nRan 120000 tests from 2021-2023", "asha.txt", "c1");
    const text = JSON.stringify(buildProfile(loose, { ...details, shares: { linkedin: true, email: false, phone: false, whatsapp: false }, linkedin: "linkedin.com/in/shared" }).roles);
    expect(text).not.toMatch(/asha@|98765|asha-v/);
    expect(text).toContain("Ran 120000 tests from 2021-2023");
  });

  it("survives being stored, without name or contact details in the stored part", () => {
    const stored = JSON.parse(JSON.stringify(toStored(buildProfile(resume, details))));
    expect(JSON.stringify(stored)).not.toMatch(/Asha|example\.com/);
    expect(fromStored({ id: "x", name: "Asha Varma", shares: ["email", "address"], profile: stored })).toMatchObject({ skills: ["Selenium, Java"], location: "Bengaluru", shares: ["email"], contact: {} });
  });

  it.each([null, [], { roles: null, skills: "x" }, { roles: [null, { lines: [1, {}] }], projects: [7], courses: ["x"], yearsExperience: "NaN" }])("can rank a damaged profile %j", (profile) => {
    expect(() => rankCandidates(parseJob("QA Engineer\nSelenium"), [fromStored({ id: "x", name: "X", profile })])).not.toThrow();
  });

  it("needs agreement and at least one contact choice", () => {
    expect(checkCandidate({ ...details, agreed: false }).agreed).toBeTruthy();
    expect(checkCandidate({ ...details, shares: { linkedin: false, email: false, phone: false, whatsapp: false } }).shares).toBeTruthy();
  });

  it("only builds LinkedIn links from a real profile address", () => {
    const shared = { ...details, shares: { ...details.shares, linkedin: true } };
    expect(checkCandidate({ ...shared, linkedin: "javascript:alert(1)//linkedin.com/in/a" }).linkedin).toBeTruthy();
    expect(buildProfile(resume, { ...shared, linkedin: "in.linkedin.com/in/asha-v/" }).contact.linkedin).toBe("https://www.linkedin.com/in/asha-v");
  });
});

describe("contact links", () => {
  const email = writeOutreach("a+b@example.com", "Asha Varma", "R&D Tester", ["Java"]);

  it("opens a filled in Gmail draft", () => {
    const url = new URL(gmailLink(email));
    expect(url.origin).toBe("https://mail.google.com");
    expect(url.searchParams.get("to")).toBe("a+b@example.com");
    expect(url.searchParams.get("su")).toBe("R&D Tester: are you open to a chat?");
    expect(url.searchParams.get("body")).toContain("Hi Asha,");
  });

  it("keeps an address from adding other recipients", () => {
    expect(mailLink({ ...email, to: "a@example.com?bcc=x@example.com" })).not.toContain("?bcc");
  });

  it.each(["98765 43210", "098765 43210", "+91 98765-43210"])("opens WhatsApp for %s", (phone) => {
    expect(whatsappLink(phone, "Hi & hello")).toBe("https://wa.me/919876543210?text=Hi%20%26%20hello");
  });

  it("makes a dialable number", () => expect(callLink("+91 98765-43210")).toBe("tel:+919876543210"));
});
