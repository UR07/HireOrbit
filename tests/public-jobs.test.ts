import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "./database";

const company = { name: "Leela Menon", jobTitle: "HR Manager", company: "Tidepay", website: "tidepay.example", hiringFor: "own", proofKind: "gstin", proof: "27AAPFU0939F1ZV" };
const person = { name: "Asha Varma", phone: "", linkedin: "", shares: ["email"], agreed: true };

let database: Awaited<ReturnType<typeof openDatabase>>;
let leela: string, asha: string, admin: string, job: string;
const call = (...args: Parameters<typeof database.call>) => database.call(...args);
/** What someone who is not signed in gets. */
const visit = <T = any>(sql: string, values: unknown[] = []) => database.as("anon", "", async (query) => (await query<{ result: T }>(`select ${sql} as result`, values)).rows[0].result);
const openJobs = () => visit("public.open_jobs()");
const decide = (decision: string) => call(admin, "review_recruiter", { recruiter: leela, decision });
const listed = () => call(leela, "list_candidates", { job });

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
  job = await call(leela, "post_job", { title: "Tester", body: "Selenium in Pune" });
  await decide("approved");
  await call(asha, "save_candidate", { details: person, profile: {} });
  await database.db.exec("truncate net.sent");
});

describe("a public job", () => {
  it("is open to anyone and does not name the recruiter", async () => {
    const [shown] = await openJobs();
    expect(shown).toMatchObject({ id: job, title: "Tester", text: "Selenium in Pune", company: "Tidepay", website: "tidepay.example", forClient: false });
    expect(await visit("public.open_job($1)", [job])).toEqual(shown);
    expect(JSON.stringify(shown)).not.toMatch(/Leela|leela@/);
    expect(Object.keys(shown).sort()).toEqual(["company", "forClient", "id", "openUntil", "postedAt", "text", "title", "website"]);
  });

  it.each([
    ["the company is not approved", () => decide("rejected")],
    ["the company is suspended", () => decide("suspended")],
    ["the recruiter closes it", () => call(leela, "close_job", { job })],
    ["it is 60 days old", () => database.db.exec("update jobs set created_at = now() - interval '60 days'")],
  ])("disappears when %s", async (_name, change) => {
    await change();
    expect(await openJobs()).toEqual([]);
    expect(await visit("public.open_job($1)", [job])).toBeNull();
    await expect(call(asha, "show_interest", { job })).rejects.toThrow(/no longer open/);
  });
});

describe("I am interested", () => {
  it("shows the candidate and the recruiter the same thing, and can be taken back", async () => {
    await call(asha, "show_interest", { job });
    await call(asha, "show_interest", { job });
    expect(await call(asha, "my_interests")).toMatchObject([{ job, title: "Tester", company: "Tidepay", open: true }]);
    expect((await listed())[0].interestedIn).toEqual([job]);
    await call(asha, "take_back_interest", { job });
    expect(await call(asha, "my_interests")).toEqual([]);
    expect((await listed())[0].interestedIn).toEqual([]);
  });

  it("does not hand over contact details", async () => {
    await call(asha, "show_interest", { job });
    expect(JSON.stringify(await listed())).not.toContain("asha@example.com");
    expect(await call(asha, "my_contact_opens")).toEqual([]);
  });

  it("needs a candidate profile that is not paused", async () => {
    await expect(call(leela, "show_interest", { job })).rejects.toThrow(/Make your profile/);
    await expect(database.as("anon", "", (query) => query("select public.show_interest($1)", [job]))).rejects.toThrow(/permission denied/);
    await call(asha, "set_paused", { paused: true });
    await expect(call(asha, "show_interest", { job })).rejects.toThrow(/paused/);
  });

  it("stays between the candidate and that company", async () => {
    await call(asha, "show_interest", { job });
    const ravi = await database.addUser("ravi@other.example");
    await call(ravi, "submit_recruiter", { details: { ...company, name: "Ravi", company: "Other", website: "other.example" } });
    await call(admin, "review_recruiter", { recruiter: ravi, decision: "approved" });
    const theirs = await call(ravi, "post_job", { title: "Tester", body: "Java" });
    expect((await call(ravi, "list_candidates", { job: theirs }))[0].interestedIn).toEqual([]);

    const meera = await database.addUser("meera@example.com");
    await call(meera, "save_candidate", { details: { ...person, name: "Meera" }, profile: {} });
    expect(await call(meera, "my_interests")).toEqual([]);
    await call(meera, "take_back_interest", { job });
    expect(await call(asha, "my_interests")).toHaveLength(1);
  });

  it("puts interested people inside the 300 that a recruiter receives", async () => {
    await call(asha, "show_interest", { job });
    await database.db.exec(`with people as (insert into auth.users (email) select 'p' || n || '@example.com' from generate_series(1, 300) n returning id, email)
      insert into candidates (user_id, name, email, shares, profile, updated_at) select id, 'Someone', email, '{email}', '{}', now() + interval '1 hour' from people`);
    const people = await listed();
    expect(people).toHaveLength(300);
    expect(people[0].name).toBe("Asha Varma");
  });

  it("stops at 30 jobs a day", async () => {
    await database.db.exec("insert into jobs (recruiter_id, title, body) select recruiter_id, 'More', 'x' from jobs, generate_series(1, 30)");
    await database.db.query("insert into interests (job_id, candidate_id) select j.id, c.id from jobs j, candidates c where j.id <> $1", [job]);
    await expect(call(asha, "show_interest", { job })).rejects.toThrow(/30 jobs in a day/);
  });

  it("goes away with the candidate's account", async () => {
    await call(asha, "show_interest", { job });
    await call(asha, "delete_my_account");
    expect((await database.db.query("select * from interests")).rows).toEqual([]);
  });

  it("emails the recruiter once a day, without the candidate's name", async () => {
    await call(asha, "show_interest", { job });
    await call(asha, "take_back_interest", { job });
    await call(asha, "show_interest", { job });
    const { rows } = await database.db.query<{ body: { to: string[]; text: string } }>("select body from net.sent");
    expect(rows).toHaveLength(1);
    expect(rows[0].body.to).toEqual(["leela@tidepay.example"]);
    expect(rows[0].body.text).toMatch(/answered your job on HireOrbit: Tester/);
    expect(rows[0].body.text).not.toContain("Asha");
  });
});
