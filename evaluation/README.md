# Does matching by meaning beat today's rules?

This compares HireOrbit's current matching with an AI model that compares meaning.
Every job and person is invented. Nothing here runs on the live site.

`npm run evaluate` scores every method and writes [RESULTS.md](RESULTS.md).

## The test

* 14 jobs from different fields: 10 for experienced people, 4 for freshers.
* 5 people for each job: 2 who use the job's own words, 2 who did the same work but describe it in other words, and 1 lookalike who shares words but does different work.
* Each job ranks everyone on its track: 50 experienced people or 20 freshers.
* The share given to meaning was chosen on 7 jobs. The other 7 were held out until that was fixed, so read the held out rows.

## The model

`gte-small` is built into Supabase Edge Functions. It is English only and reads up to 512 tokens at a time, so each resume line is compared separately.

## Limits

* One author wrote both the jobs and the people. Real resumes are longer and messier.
* 14 jobs is a small test. It shows a direction, not an exact improvement.
* Location, salary and joining time are left out, because this test is about the work.
* The model still ranks many lookalikes too high.

## After changing cases.ts

1. `npm run evaluate` writes the new lines to `texts.json`, then stops and asks for the next step.
2. `cd evaluation && npm install --no-package-lock && npm run embed` downloads the model from Hugging Face and saves `vectors.json`.
3. `npm run evaluate` again.
