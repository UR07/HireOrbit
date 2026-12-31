# HireOrbit

One app with two sides. Recruiters verify their company, post a job and get a ranked shortlist with the resume line behind every match. Candidates add a resume and choose how recruiters may reach them.

## What works now

* Starts from a list of tech and non tech roles or a pasted job description, and lets the recruiter correct what it understood.
* Reads PDF, DOCX and TXT resumes inside the browser. Files are not uploaded or stored.
* Ranks experienced people and freshers in separate lists with separate scorecards.
* Explains each score and quotes the resume.
* Opens with a choice of Recruiter or Candidate.
* Checks recruiters: personal email addresses are refused, the work email must match the company website, and a GSTIN, CIN or LinkedIn company page is needed. A reviewer approves each company at `/review`. Before that, the recruiter sees only sample people.
* Refuses job posts that ask candidates for money.
* Builds a candidate profile from a resume or the PDF of their own LinkedIn profile. The candidate picks what to share, and can pause or delete the profile. They see which company opened their details and can report it. A report about money suspends the recruiter until a reviewer checks.
* Shows when each person could start. Candidates give their days of notice or their last working day, and say whether the notice can be bought out or shortened. Recruiters pick a hire by date and see who can join by then, who could with a shorter notice, and who starts later. The date only colours or filters the list. It never changes the order.
* Puts the hire by date into a job when it is posted, and reads it back from the text, so candidates see it and no database change is needed. A date changed after posting stays on the recruiter's device.
* Lets a candidate say how they like to work, as a place between calm and rush and three words. Recruiters see both beside the name, and they never change the score. Choosing them is optional.
* Gives every open job of an approved company a public page at `/jobs`. A candidate presses "I am interested", and the recruiter sees it beside their profile.
* Emails a candidate when a company opens their contact details, and a recruiter when a reviewer decides or, once a day, when someone is interested in a job. Candidates can turn theirs off.
* Opens LinkedIn, a filled in Gmail draft, a phone call or WhatsApp in one click.

All sample people, companies and contact details are invented.

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

Without a database the demo with sample people still works. For sign in, copy `.env.example` to `.env.local` and fill in the Supabase address and publishable key.

Check a change with `npm run typecheck`, `npm test` and `npm run build`.

## How the score works

| Signal | Experienced | Fresher |
| :-- | :-- | :-- |
| Skills, with more credit when shown in real work | 40 | 35 |
| Relevant experience | 25 | not used |
| Similar work, projects or internships | 20 | 30 |
| Skill test | not used | 20 |
| Location, salary and joining | 15 | 10 |
| Course or certificate | not used | 5 |

Name, contact details, employer and college are removed before scoring. When a resume does not mention something practical, or there is no test result, it gets half credit. A limit removes people only when the recruiter marks it as firm. The one exception is that freshers are left out of jobs asking for two or more years.

## Accounts and access

Browsers cannot read any table. `supabase/migrations` holds the functions that decide who may do what, and `tests/access.test.ts` runs them against an in memory Postgres. An approved recruiter with a posted job can list people, and opens contact details one person at a time, up to 30 new people a day.

To add a reviewer, run this in the Supabase SQL editor with their email in lower case:

```
insert into private.admins (email) values ('reviewer@example.com');
```

## Public jobs

`/jobs` and `/jobs/[id]` are drawn on the server from `open_jobs` and `open_job`, the only two database functions that work without signing in. A job is public while it is open, its company is approved and it is less than 60 days old. Phone numbers and emails in the text are hidden, and a job that asks for money is left out.

These are the only pages search engines may list. `sitemap.xml` names them, and each job with a clear city carries the data Google's job search reads.

## Email alerts

Database triggers send the emails through [Resend](https://resend.com) from `alerts@hireorbit.space`. They need the domain verified in Resend, and an API key with sending access saved in Supabase Vault under the name `resend_api_key`. Without the key nothing is sent and the rest works as before.

At most 70 alerts go out in 24 hours, because Resend's free plan stops at 100 emails a day and sign in codes need some. An alert over the limit is skipped, and the candidate still sees the company on their page. `private.emails` lists what was handed to Resend, and `net._http_response` holds the recent answers.

## Known limits

* Matching uses a fixed list of about 100 skills and their related skills in `src/lib/matching/skills.ts`. It does not use an AI model yet, so unusual wording can be missed.
* The weights are a starting proposal. The tests use invented people, so they check the logic and do not prove accuracy in real hiring.
* Unusual resume layouts, such as two columns, may be read in the wrong order. Scanned images are rejected.
* The Google button for candidates and reviewers, and the LinkedIn button for recruiters and candidates, appear once each is switched on in Supabase.
* LinkedIn shares a name, photo and email but not the employer. A recruiter who signs in with it types a work email that is not confirmed, so the reviewer has to compare the profile with the company.
* Sign in emails only reach members of the Supabase organisation until an email sender is connected in Supabase.
* Approved recruiters receive the 300 most recently updated profiles, and the ranking runs in their browser. Move it to the server before the candidate list grows past that.
* The GSTIN and CIN checks catch invented numbers only. The reviewer must confirm the company in the official records.

## Where things are

* `src/lib/matching` reads jobs and ranks people
* `src/lib/resume` reads resume files
* `src/lib/accounts` checks recruiters, builds candidate profiles and makes contact links
* `src/lib/start-date.ts` turns days of notice into dates and places on the timeline
* `src/lib/work-style.ts` holds how someone likes to work: what a place means and how it is saved
* `src/components` holds the screens
* `tests` covers parsing, ranking, fairness, account checks, contact links and database access
