import { sayHow, soonest } from "@/lib/start-date";
import type { Meaning } from "./meaning";
import { findSkills, getSkill } from "./skills";
import type {
  Candidate,
  Excluded,
  JobRequirements,
  MatchResult,
  RankedShortlist,
  RequiredSkill,
  ScorableCandidate,
  ScorePart,
  SkillMatch,
  Track,
} from "./types";
import { courseFits, familyTransfer, titleFamily } from "./vocabulary";

/** Starting weights from the build plan. They need testing with real recruiters. */
export const WEIGHTS = {
  experienced: { skills: 40, experience: 25, similarity: 20, practical: 15 },
  fresher: { skills: 35, similarity: 30, test: 20, practical: 10, course: 5 },
} as const;

/** With AI, similar work counts most, because it no longer depends on using the same words. */
export const WEIGHTS_WITH_AI = {
  experienced: { skills: 20, experience: 20, similarity: 45, practical: 15 },
  fresher: { skills: 15, similarity: 50, test: 20, practical: 10, course: 5 },
} as const;

/** Credit given when a resume does not say, so silence is neither rewarded nor punished. */
const UNKNOWN = 0.5;
/** A skill only named in a list counts for less than one shown in real work. */
const LISTED_CREDIT = 0.7;
/** The share of a job's wording that a strong match usually covers. */
const FULL_COVERAGE = 0.55;
/** How close in meaning someone is before a line of theirs is shown as similar work. Only 1 in 20 unrelated people reach it. */
const CLOSE_MEANING = 0.3;

export function trackFor(yearsExperience: number): Track {
  return yearsExperience < 1 ? "fresher" : "experienced";
}

export function toScorable(candidate: Candidate): ScorableCandidate {
  return {
    yearsExperience: candidate.yearsExperience,
    location: candidate.location,
    willingToRelocate: candidate.willingToRelocate,
    roles: candidate.roles.map(({ title, years, internship, lines }) => ({ title, years, internship, lines })),
    projects: candidate.projects,
    skills: candidate.skills,
    courses: candidate.courses.map(({ name }) => name),
    certificates: candidate.certificates,
    test: candidate.test,
    expectedSalaryLpa: candidate.expectedSalaryLpa,
    noticeDays: candidate.noticeDays,
    sooner: candidate.sooner,
  };
}

type Evidence = {
  /** Skill to the best line of real work that shows it. */
  shown: Map<string, string>;
  /** Skill to the list or certificate that names it. */
  listed: Map<string, string>;
};

function collectEvidence(person: ScorableCandidate): Evidence {
  const shown = new Map<string, string>();
  const listed = new Map<string, string>();
  const add = (map: Map<string, string>, line: string) => {
    for (const id of findSkills(line)) if (!map.has(id)) map.set(id, line);
  };
  for (const work of [...person.roles, ...person.projects]) {
    for (const line of work.lines) add(shown, line);
    add(shown, work.title);
  }
  for (const line of [...person.skills, ...person.certificates]) add(listed, line);
  return { shown, listed };
}

function matchSkill({ id, need }: RequiredSkill, { shown, listed }: Evidence): SkillMatch {
  if (shown.has(id)) return { id, need, status: "shown", credit: 1, evidence: shown.get(id) };
  let best: SkillMatch = listed.has(id)
    ? { id, need, status: "listed", credit: LISTED_CREDIT, evidence: listed.get(id) }
    : { id, need, status: "missing", credit: 0 };
  for (const [relatedId, strength] of Object.entries(getSkill(id).related ?? {})) {
    const evidence = shown.get(relatedId) ?? listed.get(relatedId);
    if (!evidence) continue;
    const credit = strength * (shown.has(relatedId) ? 1 : LISTED_CREDIT) * 0.8;
    if (credit > best.credit) best = { id, need, status: "related", credit, evidence, relatedTo: relatedId };
  }
  return best;
}

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const showYears = (years: number) => plural(Math.round(years * 10) / 10, "year");

function skillsPart(matches: SkillMatch[], weight: number): ScorePart {
  const must = matches.filter(({ need }) => need === "must");
  const nice = matches.filter(({ need }) => need === "nice");
  let value = UNKNOWN;
  if (must.length && nice.length) value = 0.85 * average(must.map((m) => m.credit)) + 0.15 * average(nice.map((m) => m.credit));
  else if (matches.length) value = average(matches.map((m) => m.credit));
  const found = (group: SkillMatch[]) => group.filter(({ status }) => status === "shown" || status === "listed").length;
  const notes = [
    must.length ? `${found(must)} of ${must.length} must have` : "",
    nice.length ? `${found(nice)} of ${nice.length} nice to have` : "",
  ].filter(Boolean);
  return {
    key: "skills",
    label: "Skills",
    weight,
    value,
    note: matches.length ? `Found ${notes.join(" and ")}` : "The job lists no skills we recognise",
    unknown: matches.length === 0,
  };
}

function experiencePart(person: ScorableCandidate, job: JobRequirements, weight: number, meaning?: Meaning): ScorePart {
  const mustIds = job.skills.filter(({ need }) => need === "must").map(({ id }) => id);
  const relevant = person.roles.reduce((sum, role, index) => {
    if (role.internship) return sum;
    const found = new Set(findSkills([role.title, ...role.lines].join("\n")));
    const skillShare = mustIds.length ? mustIds.filter((id) => found.has(id)).length / mustIds.length : 0;
    return sum + role.years * Math.max(familyTransfer(titleFamily(role.title), job.family), skillShare, meaning?.roles[index] ?? 0);
  }, 0);
  // Overlapping jobs must not add up to more than the time actually worked.
  const years = Math.min(relevant, person.yearsExperience);
  const needed = Math.max(job.minYears, 1);
  let value = Math.min(1, years / needed);
  if (job.maxYears !== undefined && person.yearsExperience > job.maxYears) {
    value *= Math.max(0.6, 1 - 0.08 * (person.yearsExperience - job.maxYears));
  }
  const wanted = job.maxYears !== undefined ? `${job.minYears} to ${job.maxYears}` : `${job.minYears} or more`;
  return {
    key: "experience",
    label: "Relevant experience",
    weight,
    value,
    note: `${showYears(years)} relevant, job asks for ${wanted}`,
    unknown: false,
  };
}

const COMMON = new Set(
  "a an and are as at be by for from have has in into is it its of on or our per that the their they this to we with will you your who can all any more must should role job work working experience years year team teams candidate candidates looking hiring company skills strong good knowledge ability required requirements responsibilities preferred plus nice day new using use used within across other etc including understanding least minimum location salary notice period days lpa lakhs join office"
    .split(" "),
);

function terms(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}][\p{L}\p{N}+#]{2,}/gu) ?? [];
  const stems = words.filter((word) => !COMMON.has(word)).map((word) => word.replace(/(?:ings?|ers?|ed|es|s)$/, ""));
  return new Set([...findSkills(text).map((id) => `skill:${id}`), ...stems.filter((stem) => stem.length > 2)]);
}

const workText = (person: ScorableCandidate) =>
  [...person.roles, ...person.projects].flatMap(({ title, lines }) => [title, ...lines]).join("\n");

type Rarity = (term: string) => number;

/** Words that few candidates use say more about a match than words everyone uses. */
function rarityIn(people: ScorableCandidate[]): Rarity {
  const counts = new Map<string, number>();
  for (const person of people) for (const term of terms(workText(person))) counts.set(term, (counts.get(term) ?? 0) + 1);
  // A fixed floor keeps weights stable when only one or two resumes are ranked.
  const size = Math.max(people.length, 20);
  return (term) => Math.log(1 + size / (1 + (counts.get(term) ?? 0)));
}

function similarityPart(person: ScorableCandidate, job: JobRequirements, weight: number, track: Track, rarity: Rarity, meaning?: Meaning): ScorePart {
  const text = workText(person);
  const have = terms(text);
  const label = track === "fresher" ? "Projects and internships" : "Similar work";
  if (!text.trim()) return { key: "similarity", label, weight, value: 0, note: "No projects or work described", unknown: false };

  let total = 0;
  let covered = 0;
  for (const term of terms(`${job.title}\n${job.description}`)) {
    // Skills already say what they mean, so they count double.
    const size = rarity(term) * (term.startsWith("skill:") ? 2 : 0.5);
    total += size;
    if (have.has(term)) covered += size;
    else if (term.startsWith("skill:")) {
      const related = getSkill(term.slice(6)).related ?? {};
      const best = Math.max(0, ...Object.entries(related).map(([id, strength]) => (have.has(`skill:${id}`) ? strength : 0)));
      covered += size * best * 0.7;
    }
  }
  const value = meaning?.value ?? (total ? Math.min(1, covered / total / FULL_COVERAGE) : 0);
  const strength = value >= 0.75 ? "Close to" : value >= 0.4 ? "Partly like" : "Little overlap with";
  const internships = person.roles.filter(({ internship }) => internship).length;
  const count = [
    internships ? plural(internships, "internship") : "",
    person.projects.length ? plural(person.projects.length, "project") : "",
  ].filter(Boolean).join(" and ");
  const note = track === "fresher" && count ? `${strength} the job, from ${count}` : `${strength} the work in this job${meaning ? ", compared by meaning" : ""}`;
  return { key: "similarity", label, weight, value, note, unknown: false };
}

function testPart(person: ScorableCandidate, job: JobRequirements, weight: number): ScorePart {
  // A test for another line of work says nothing about this job.
  const test = person.test?.family === job.family ? person.test : undefined;
  return {
    key: "test",
    label: "Skill test",
    weight,
    value: test ? test.score / 100 : UNKNOWN,
    note: test ? `${test.score} out of 100 in ${test.name}` : "No test for this kind of work yet",
    unknown: !test,
  };
}

type Check = { limit: "location" | "salary" | "notice"; value: number; known: boolean; fails: boolean; note: string };

function practicalChecks(person: ScorableCandidate, job: JobRequirements): Check[] {
  const checks: Check[] = [];
  if (job.location && !job.remote) {
    const same = person.location === job.location;
    const known = person.location !== undefined;
    checks.push({
      limit: "location",
      known,
      value: !known ? UNKNOWN : same ? 1 : person.willingToRelocate ? 0.8 : 0,
      fails: known && !same && !person.willingToRelocate,
      note: !known ? "location not stated" : same ? `in ${job.location}` : person.willingToRelocate ? `in ${person.location}, will relocate` : `in ${person.location}`,
    });
  }
  if (job.maxSalaryLpa !== undefined) {
    const asked = person.expectedSalaryLpa;
    const over = asked === undefined ? 0 : asked / job.maxSalaryLpa - 1;
    checks.push({
      limit: "salary",
      known: asked !== undefined,
      value: asked === undefined ? UNKNOWN : over <= 0 ? 1 : Math.max(0, 1 - over * 3),
      fails: over > 0,
      note: asked === undefined ? "salary not stated" : `expects ${asked} LPA`,
    });
  }
  if (job.maxNoticeDays !== undefined) {
    const notice = person.noticeDays;
    const early = soonest(person);
    checks.push({
      limit: "notice",
      known: notice !== undefined,
      value: notice === undefined ? UNKNOWN : notice <= job.maxNoticeDays ? 1 : Math.max(0, 1 - (notice - job.maxNoticeDays) / 60),
      fails: notice !== undefined && notice > job.maxNoticeDays,
      note: notice === undefined ? "notice period not stated" : notice === 0 ? "can join now" : `${notice} days notice${early === undefined ? "" : `, ${early} ${sayHow(person.sooner!)}`}`,
    });
  }
  return checks;
}

function practicalPart(checks: Check[], weight: number): ScorePart {
  const note = checks.map((check) => check.note).join(", ");
  return {
    key: "practical",
    label: "Location, salary and joining",
    weight,
    value: checks.length ? average(checks.map(({ value }) => value)) : 1,
    note: note ? note[0].toUpperCase() + note.slice(1) : "The job sets no limits",
    unknown: checks.some(({ known }) => !known),
  };
}

function coursePart(person: ScorableCandidate, job: JobRequirements, weight: number): ScorePart {
  const { family } = job;
  const fit = family && [...person.courses, ...person.certificates].find((course) => courseFits(course, family));
  return {
    key: "course",
    label: "Course or certificate",
    weight,
    value: fit ? 1 : 0,
    note: fit ?? "Nothing directly related",
    unknown: false,
  };
}

function exclusionReasons(person: ScorableCandidate, job: JobRequirements, matches: SkillMatch[], checks: Check[]): string[] {
  const reasons: string[] = [];
  // Someone new to work cannot fill a job that asks for two or more years.
  if (trackFor(person.yearsExperience) === "fresher" && job.minYears >= 2) {
    reasons.push(`Job asks for ${job.minYears} or more years`);
  }
  for (const { id, essential } of job.skills) {
    if (essential && matches.find((match) => match.id === id)?.status === "missing") reasons.push(`No sign of ${getSkill(id).name}`);
  }
  for (const { limit, fails, note } of checks) {
    if (fails && job.firmLimits.includes(limit)) reasons.push(note[0].toUpperCase() + note.slice(1));
  }
  return reasons;
}

/**
 * Ranks candidates for one job. Freshers and experienced people get separate lists.
 * `readMeaning` comes from compareMeaning. Without it, similar work is judged by shared words.
 */
export function rankCandidates(job: JobRequirements, candidates: Candidate[], readMeaning?: (person: ScorableCandidate) => Meaning): RankedShortlist {
  const weights = readMeaning ? WEIGHTS_WITH_AI : WEIGHTS;
  const people = candidates.map((candidate) => ({ candidate, person: toScorable(candidate) }));
  const rarity = rarityIn(people.map(({ person }) => person));
  const results: MatchResult[] = [];
  const excluded: Excluded[] = [];

  for (const { candidate, person } of people) {
    const evidence = collectEvidence(person);
    const skills = job.skills.map((skill) => matchSkill(skill, evidence));
    const checks = practicalChecks(person, job);
    const reasons = exclusionReasons(person, job, skills, checks);
    if (reasons.length) {
      excluded.push({ candidate, reasons });
      continue;
    }

    const track = trackFor(person.yearsExperience);
    const meaning = readMeaning?.(person);
    const parts =
      track === "experienced"
        ? [
            skillsPart(skills, weights.experienced.skills),
            experiencePart(person, job, weights.experienced.experience, meaning),
            similarityPart(person, job, weights.experienced.similarity, track, rarity, meaning),
            practicalPart(checks, weights.experienced.practical),
          ]
        : [
            skillsPart(skills, weights.fresher.skills),
            similarityPart(person, job, weights.fresher.similarity, track, rarity, meaning),
            testPart(person, job, weights.fresher.test),
            practicalPart(checks, weights.fresher.practical),
            coursePart(person, job, weights.fresher.course),
          ];
    const score = Math.round(parts.reduce((sum, { weight, value }) => sum + weight * value, 0));
    results.push({ candidate, track, score, parts, skills, similarLine: meaning && meaning.value >= CLOSE_MEANING ? meaning.line : undefined });
  }

  const strongestFirst = (a: MatchResult, b: MatchResult) =>
    b.score - a.score || b.parts[0].value - a.parts[0].value || a.candidate.id.localeCompare(b.candidate.id);
  return {
    experienced: results.filter(({ track }) => track === "experienced").sort(strongestFirst),
    fresher: results.filter(({ track }) => track === "fresher").sort(strongestFirst),
    excluded,
  };
}
