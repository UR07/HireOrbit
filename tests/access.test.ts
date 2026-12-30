import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PUBLIC_MAIL } from "@/lib/accounts/recruiter-checks";
import { openDatabase } from "./database";

const company = { name: "Leela Menon", jobTitle: "HR Manager", company: "Tidepay", website: "tidepay.example", hiringFor: "own", proofKind: "gstin", proof: "27AAPFU0939F1ZV" };
const person = { name: "Asha Varma", phone: "+91 98765 43210", linkedin: "https://www.linkedin.com/in/asha", shares: ["email"], agreed: true };
const profile = { skills: ["Selenium"] };

let database: Awaited<ReturnType<typeof openDatabase>>;
let leela: string, asha: string, admin: string;
const call = (...args: Parameters<typeof database.call>) => database.call(...args);

beforeAll(async () => {
  database = await openDatabase();
});

beforeEach(async () => {
  database.signInMethod("otp");
  await database.db.exec("truncate auth.users, private.admins cascade");
  leela = await database.addUser("Leela@tidepay.example");
  asha = await database.addUser("asha@example.com");
  admin = await database.addUser("reviewer@example.com");
  await database.db.query("insert into private.admins values ('reviewer@example.com')");
});

async function approvedWithJob() {
  await call(leela, "submit_recruiter", { details: company });
  await call(admin, "review_recruiter", { recruiter: leela, decision: "approved" });
  return call(leela, "post_job", { title: "Tester", body: "Selenium" });
}

async function joined(details = {}) {
  await call(asha, "save_candidate", { details: { ...person, ...details }, profile });
  return (await database.db.query<{ id: string }>("select id from candidates where user_id = $1", [asha])).rows[0].id;
}

describe("direct access", () => {
  it.each(["recruiters", "candidates", "jobs", "contact_opens", "reports", "interests"])("hides the %s table from browsers", async (table) => {
    await joined();
    for (const role of ["anon", "authenticated"] as const) {
      await expect(database.as(role, asha, (query) => query(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
    }
  });

  it("gives visitors who are not signed in only the two functions for public jobs", async () => {
    const { rows } = await database.db.query("select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute') order by p.proname");
    expect(rows).toEqual([{ proname: "open_job" }, { proname: "open_jobs" }]);
  });

  it("keeps the reviewer list out of reach", async () => {
    await expect(database.as("authenticated", asha, (query) => query("insert into private.admins values ('asha@example.com')"))).rejects.toThrow(/permission denied/);
  });
});

describe("recruiter verification", () => {
  it("uses the signed in email, not one the browser claims", async () => {
    const fake = await database.addUser("scam@other.example");
    await expect(call(fake, "submit_recruiter", { details: { ...company, workEmail: "leela@tidepay.example" } })).rejects.toThrow(/does not belong/);
  });

  it("accepts a Google account that the company manages", async () => {
    await database.linkGoogle(leela, "leela@tidepay.example", "tidepay.example");
    database.signInMethod("oauth");
    await call(leela, "submit_recruiter", { details: company });
    expect((await call(leela, "my_account")).recruiter.status).toBe("review");
  });

  it("refuses a personal Google account made with a work address", async () => {
    await database.linkGoogle(leela, "leela@tidepay.example");
    database.signInMethod("oauth");
    await expect(call(leela, "submit_recruiter", { details: company })).rejects.toThrow(/with a code sent to your work email/);
  });

  it("stops an approved recruiter who comes back with a personal Google account", async () => {
    const job = await approvedWithJob();
    await joined();
    await database.linkGoogle(leela, "leela@tidepay.example");
    database.signInMethod("oauth");
    await expect(call(leela, "list_candidates", { job })).rejects.toThrow(/with a code sent to your work email/);
    database.signInMethod("password");
    await expect(call(leela, "list_candidates", { job })).rejects.toThrow(/with a code sent to your work email/);
  });

  it("lets a reviewer and a candidate use a personal Google account", async () => {
    await call(leela, "submit_recruiter", { details: company });
    database.signInMethod("oauth");
    await joined();
    await call(admin, "review_recruiter", { recruiter: leela, decision: "approved" });
    expect((await call(leela, "my_account")).recruiter.status).toBe("approved");
  });

  it("refuses an email that was never confirmed", async () => {
    const pending = await database.addUser("new@tidepay.example", false);
    await expect(call(pending, "submit_recruiter", { details: company })).rejects.toThrow(/Sign in first/);
  });

  it("refuses the same personal mailboxes as the form", async () => {
    for (const domain of PUBLIC_MAIL) {
      const user = await database.addUser(`x@${domain}`);
      await expect(call(user, "submit_recruiter", { details: { ...company, website: domain } }), domain).rejects.toThrow(/official company email/);
    }
  });

  it("cannot approve itself", async () => {
    await call(leela, "submit_recruiter", { details: { ...company, status: "approved" } });
    expect((await call(leela, "my_account")).recruiter.status).toBe("review");
    await expect(call(leela, "review_recruiter", { recruiter: leela, decision: "approved" })).rejects.toThrow(/Only reviewers/);
    await expect(call(leela, "review_queue")).rejects.toThrow(/Only reviewers/);
  });

  it("goes back to review when a refused company applies again", async () => {
    await call(leela, "submit_recruiter", { details: company });
    await call(admin, "review_recruiter", { recruiter: leela, decision: "rejected", note: "GSTIN is another company" });
    expect((await call(leela, "my_account")).recruiter).toMatchObject({ status: "rejected", note: "GSTIN is another company" });
    await call(leela, "submit_recruiter", { details: company });
    expect((await call(admin, "review_queue"))[0]).toMatchObject({ status: "review", workEmail: "leela@tidepay.example" });
  });
});

describe("recruiters who sign in with LinkedIn", () => {
  const applied = { ...company, workEmail: "Meera@tidepay.example", linkedin: "https://www.linkedin.com/in/meera" };
  let meera: string;
  beforeEach(async () => {
    meera = await database.addUser("meera@gmail.com");
    await database.linkLinkedin(meera, "Meera Shah");
    database.signInMethod("oauth");
  });

  it("show the reviewer who LinkedIn says they are, then can be approved", async () => {
    await call(meera, "submit_recruiter", { details: applied });
    expect((await call(admin, "review_queue"))[0]).toMatchObject({ workEmail: "meera@tidepay.example", emailConfirmed: false, linkedin: applied.linkedin, linkedinAccount: { name: "Meera Shah" } });
    const job = await call(meera, "post_job", { title: "Tester", body: "Selenium" });
    await expect(call(meera, "list_candidates", { job })).rejects.toThrow(/under review/);
    await call(admin, "review_recruiter", { recruiter: meera, decision: "approved" });
    expect(await call(meera, "list_candidates", { job })).toEqual([]);
  });

  it("still need a company address and a profile link", async () => {
    await expect(call(meera, "submit_recruiter", { details: { ...applied, workEmail: "meera@gmail.com" } })).rejects.toThrow(/official company email/);
    await expect(call(meera, "submit_recruiter", { details: { ...applied, workEmail: "meera@other.example" } })).rejects.toThrow(/does not belong/);
    await expect(call(meera, "submit_recruiter", { details: { ...applied, linkedin: "" } })).rejects.toThrow(/LinkedIn profile/);
    await expect(call(meera, "submit_recruiter", { details: { ...applied, linkedin: "javascript:alert(1)" } })).rejects.toThrow(/check constraint/);
  });
});

describe("seeing candidates", () => {
  it("shows nobody until the company is approved", async () => {
    await joined();
    await call(leela, "submit_recruiter", { details: company });
    const job = await call(leela, "post_job", { title: "Tester", body: "Selenium" });
    await expect(call(leela, "list_candidates", { job })).rejects.toThrow(/under review/);
    await expect(call(asha, "list_candidates", { job })).rejects.toThrow(/not active/);
  });

  it("lists people without their contact details", async () => {
    const job = await approvedWithJob();
    const id = await joined();
    expect(await call(leela, "list_candidates", { job })).toEqual([{ id, name: "Asha Varma", interestedIn: [], shares: ["email"], profile }]);
  });

  it("opens only what the candidate shares, and tells them who looked", async () => {
    const job = await approvedWithJob();
    const candidate = await joined();
    expect(await call(leela, "open_contact", { candidate, job })).toEqual({ email: "asha@example.com" });
    await call(leela, "open_contact", { candidate, job });
    const opens = await call(asha, "my_contact_opens");
    expect(opens).toHaveLength(1);
    expect(opens[0]).toMatchObject({ company: "Tidepay", job: "Tester", reported: false });
  });

  it("hides paused people and needs the recruiter's own open job", async () => {
    const job = await approvedWithJob();
    const candidate = await joined();
    await call(asha, "set_paused", { paused: true });
    expect(await call(leela, "list_candidates", { job })).toEqual([]);
    await expect(call(leela, "open_contact", { candidate, job })).rejects.toThrow(/no longer available/);
    await call(asha, "set_paused", { paused: false });
    await call(leela, "close_job", { job });
    await expect(call(leela, "open_contact", { candidate, job })).rejects.toThrow(/Post this job first/);
  });

  it("stops after 30 new contacts in a day", async () => {
    const job = await approvedWithJob();
    const candidate = await joined();
    await database.db.exec(`
      insert into auth.users (email, email_confirmed_at) select 'p' || n || '@example.com', now() from generate_series(1, 30) n;
      insert into candidates (user_id, name, email, shares, profile) select id, email, email, '{email}', '{}' from auth.users where email like 'p%@example.com';
      insert into contact_opens (recruiter_id, candidate_id, job_id) select '${leela}', id, '${job}' from candidates where email like 'p%';
    `);
    await expect(call(leela, "open_contact", { candidate, job })).rejects.toThrow(/30 contacts/);
  });
});

describe("candidate control", () => {
  it("needs agreement and a safe LinkedIn link", async () => {
    await expect(joined({ agreed: false })).rejects.toThrow(/Agree/);
    await expect(joined({ linkedin: "javascript:alert(1)" })).rejects.toThrow(/check constraint/);
    await expect(joined({ shares: ["whatsapp"], phone: "" })).rejects.toThrow(/check constraint/);
    await expect(joined({ shares: [] })).rejects.toThrow(/check constraint/);
  });

  it("deletes the profile, its history and the login", async () => {
    const job = await approvedWithJob();
    const candidate = await joined();
    await call(leela, "open_contact", { candidate, job });
    await call(asha, "delete_my_account");
    const { rows } = await database.db.query("select (select count(*) from candidates)::int c, (select count(*) from contact_opens)::int o, (select count(*) from auth.users where email like 'asha%')::int u");
    expect(rows[0]).toEqual({ c: 0, o: 0, u: 0 });
  });

  it("suspends a recruiter reported for asking money until a reviewer lifts it", async () => {
    const job = await approvedWithJob();
    const candidate = await joined();
    await call(leela, "open_contact", { candidate, job });
    const [{ id }] = await call(asha, "my_contact_opens");
    await call(asha, "report_recruiter", { open_id: id, reason: "money", note: "Asked for 5000" });
    await expect(call(leela, "list_candidates", { job })).rejects.toThrow(/not active/);
    await expect(call(leela, "submit_recruiter", { details: company })).rejects.toThrow(/suspended/);
    await expect(call(leela, "delete_my_account")).rejects.toThrow(/Ask us/);
    expect((await call(admin, "review_queue"))[0]).toMatchObject({ status: "suspended", reports: [{ reason: "money", note: "Asked for 5000" }] });
    await call(admin, "review_recruiter", { recruiter: leela, decision: "approved" });
    expect(await call(leela, "list_candidates", { job })).toHaveLength(1);
  });

  it("only lets people report a recruiter who opened their details", async () => {
    const job = await approvedWithJob();
    await call(leela, "open_contact", { candidate: await joined(), job });
    const [{ id }] = await call(asha, "my_contact_opens");
    const other = await database.addUser("other@example.com");
    await expect(call(other, "report_recruiter", { open_id: id, reason: "money" })).rejects.toThrow(/only report/);
  });

  it("keeps one email on one side", async () => {
    await joined();
    await expect(call(asha, "submit_recruiter", { details: company })).rejects.toThrow(/candidate profile/);
    await call(leela, "submit_recruiter", { details: company });
    await expect(call(leela, "save_candidate", { details: person, profile })).rejects.toThrow(/recruiter account/);
  });
});
