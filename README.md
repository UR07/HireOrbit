# Candidate matching app

Recruiters paste a job description and get a ranked shortlist, with the resume line behind every match. This is the first step of the build plan: a working prototype of the matching.

## What works now

* Reads a job description and lets the recruiter correct what it understood.
* Reads PDF, DOCX and TXT resumes inside the browser. Files are not uploaded or stored.
* Ranks experienced people and freshers in separate lists with separate scorecards.
* Explains each score and quotes the resume.
* Opens an email draft, a phone call or the LinkedIn profile when the resume includes them.

All sample people, companies and contact details are invented.

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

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

## Known limits

* Matching uses a fixed list of about 100 skills and their related skills in `src/lib/matching/skills.ts`. It does not use an AI model yet, so unusual wording can be missed.
* The weights are a starting proposal. The tests use invented people, so they check the logic and do not prove accuracy in real hiring.
* Unusual resume layouts, such as two columns, may be read in the wrong order. Scanned images are rejected.
* There are no accounts, saved data or candidate sign ups yet.

## Where things are

* `src/lib/matching` reads jobs and ranks people
* `src/lib/resume` reads resume files
* `src/components` holds the screens
* `tests` covers parsing, ranking and fairness
