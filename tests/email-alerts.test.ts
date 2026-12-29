import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "./database";

const company = { name: "Leela Menon", jobTitle: "HR Manager", company: "Tide & <b>Pay</b>", website: "tidepay.example", hiringFor: "own", proofKind: "gstin", proof: "27AAPFU0939F1ZV" };
const person = { name: "Asha Varma", phone: "", linkedin: "", shares: ["email"], agreed: true };

let database: Awaited<ReturnType<typeof openDatabase>>;
let leela: string, asha: string, admin: string;
const call = (...args: Parameters<typeof database.call>) => database.call(...args);

type Sent = { url: string; headers: Record<string, string>; body: { from: string; to: string[]; subject: string; text: string; html: string } };
const sent = async () => (await database.db.query<Sent>("select url, headers, body from net.sent order by id")).rows;

beforeAll(async () => {
  database = await openDatabase();
});

beforeEach(async () => {
  await database.db.exec("truncate auth.users, private.admins cascade; truncate net.sent, vault.decrypted_secrets; insert into vault.decrypted_secrets values ('resend_api_key', 're_test')");
  leela = await database.addUser("leela@tidepay.example");
  asha = await database.addUser("asha@example.com");
  admin = await database.addUser("reviewer@example.com");
  await database.db.query("insert into private.admins values ('reviewer@example.com')");
  await call(leela, "submit_recruiter", { details: company });
});

const decide = (decision: string) => call(admin, "review_recruiter", { recruiter: leela, decision });

/** Approves Leela, adds Asha and forgets the emails so far. */
async function ready() {
  await decide("approved");
  const job = await call(leela, "post_job", { title: "Tester, pay at evil.example", body: "Selenium" });
  await call(asha, "save_candidate", { details: person, profile: {} });
  const { rows } = await database.db.query<{ id: string }>("select id from candidates");
  await database.db.exec("truncate net.sent");
  return { job, candidate: rows[0].id };
}

describe("when a company opens a candidate's details", () => {
  it("emails the candidate once", async () => {
    const opened = await ready();
    await call(leela, "open_contact", opened);
    await call(leela, "open_contact", opened);
    const emails = await sent();
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({ url: "https://api.resend.com/emails", headers: { Authorization: "Bearer re_test" }, body: { from: "HireOrbit <alerts@hireorbit.space>", to: ["asha@example.com"] } });
    expect(emails[0].body.text).toMatch(/^Hi Asha,[^]*opened your contact details[^]*Never pay for a job[^]*https:\/\/hireorbit\.space\/candidate/);
  });

  it("leaves out the job title, which nobody checked, and escapes the rest", async () => {
    await call(leela, "open_contact", await ready());
    const [{ body }] = await sent();
    expect(JSON.stringify(body)).not.toContain("evil.example");
    expect(body.html).toContain("Tide &amp; &lt;b&gt;Pay&lt;/b&gt;");
    expect(body.html).not.toContain("<b>");
  });

  it("stays silent for a candidate who turned the emails off", async () => {
    const opened = await ready();
    expect((await call(asha, "my_account")).candidate.emailAlerts).toBe(true);
    await call(asha, "set_email_alerts", { wanted: false });
    // Saving the profile again must not turn them back on.
    await call(asha, "save_candidate", { details: person, profile: {} });
    expect((await call(asha, "my_account")).candidate.emailAlerts).toBe(false);
    await call(leela, "open_contact", opened);
    expect(await sent()).toEqual([]);
  });

  it.each([
    ["there is no key yet", "truncate vault.decrypted_secrets"],
    ["sending fails", "alter table net.sent add constraint broken check (false) not valid"],
    ["70 emails went out today", "insert into private.emails (user_id, kind) select id, 'approved' from auth.users, generate_series(1, 35) where email not like 'asha%'"],
  ])("still opens the details when %s", async (_name, sql) => {
    const opened = await ready();
    await database.db.exec(sql);
    try {
      expect(await call(leela, "open_contact", opened)).toEqual({ email: "asha@example.com" });
      expect(await sent()).toEqual([]);
      expect(await call(asha, "my_contact_opens")).toHaveLength(1);
    } finally {
      await database.db.exec("alter table net.sent drop constraint if exists broken");
    }
  });
});

describe("when a reviewer decides", () => {
  it.each([["approved", /is approved/], ["rejected", /needs another look/]])("emails the recruiter: %s", async (decision, subject) => {
    await decide(decision);
    await decide(decision);
    const emails = await sent();
    expect(emails).toHaveLength(1);
    expect(emails[0].body.to).toEqual(["leela@tidepay.example"]);
    expect(emails[0].body.subject).toMatch(subject);
  });

  it("writes to the address LinkedIn confirmed, not the work email that was typed in", async () => {
    const meera = await database.addUser("meera@gmail.com");
    await database.linkLinkedin(meera, "Meera Shah");
    await call(meera, "submit_recruiter", { details: { ...company, workEmail: "someone@tidepay.example", linkedin: "https://www.linkedin.com/in/meera" } });
    await call(admin, "review_recruiter", { recruiter: meera, decision: "approved" });
    expect((await sent())[0].body.to).toEqual(["meera@gmail.com"]);
  });
});

it("keeps the email log and the key away from browsers", async () => {
  for (const table of ["private.emails", "vault.decrypted_secrets"]) {
    await expect(database.as("authenticated", asha, (query) => query(`select * from ${table}`))).rejects.toThrow(/permission denied/);
  }
});
