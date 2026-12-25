# Does matching by meaning beat matching by shared words?

`npm run evaluate` runs the live ranking with and without AI and writes [RESULTS.md](RESULTS.md).
Every job and person is invented.

## The test

* 21 jobs from different fields: 15 for experienced people, 6 for freshers.
* 5 people for each job: 2 who use the job's own words, 2 who did the same work but describe it in other words, and 1 lookalike who shares words but does different work.
* Each job ranks everyone on its track: 75 experienced people or 30 freshers.
* The settings were chosen on the 14 "first" jobs. The 7 "final" jobs were written before the live scoring with AI was built and scored after it was fixed, so read the final rows.

## Limits

* One author wrote both the jobs and the people. Real resumes are longer and messier.
* This is a small test. It shows a direction, not an exact improvement.
* Location, salary and joining time are left out, because this test is about the work.
* Lookalikes still rank too high. In most jobs, one of them beats at least one right person.
* The model reads English only.

If you change `cases.ts` or the scoring after looking at the final rows, write new final jobs. Otherwise they stop being a fair check.
