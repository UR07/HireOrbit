import { sayFull } from "@/lib/start-date";
import { findDate } from "./read-date";
import { findSkills, getSkill, locateSkill } from "./skills";
import type { Family, JobRequirements, RequiredSkill } from "./types";
import { findCity, titleFamily } from "./vocabulary";

const NICE_HEADING = /^(?:nice to have|good to have|preferred|bonus|desirable|added advantage|plus points?)\b/i;
const NICE_INLINE = /\b(?:nice to have|good to have|preferred|preferably|is a plus|a plus|bonus|added advantage|an advantage|desirable)\b/i;
const HEADING = /^[\p{L}\s/&']{3,45}:?$/u;
const LABELLED_TITLE = /^(?:job title|title|role|position|designation|job role)\s*[:|]\s*(.+)$/i;

const readLines = (text: string) => text
  .split(/\r?\n/)
  .map((line) => line.replace(/^[\s•·▪●*\-–—]+/, "").trim())
  .filter(Boolean);

/** The job title in the text, when it is clear. */
export function findTitle(text: string): string | undefined {
  const lines = readLines(text);
  for (const line of lines) {
    const labelled = line.match(LABELLED_TITLE);
    if (labelled) return labelled[1].trim();
  }
  const hiring = lines.join("\n").match(/\b(?:hiring|looking for|seeking)\s+(?:an?\s+)?((?:[\p{L}/&]+\s+){0,5}?(?:engineer|developer|tester|sdet|analyst|designer|executive|accountant|manager|associate|specialist|recruiter|representative|writer|lead|teacher|tutor|lecturer|counsellor|nurse|pharmacist|physiotherapist|technician|chef|driver|officer|supervisor|coordinator|assistant|operator|consultant|advisor|administrator|receptionist|secretary|surveyor|inspector|electrician|plumber|welder|tailor|beautician|guard|telecaller))\b/iu);
  const first = lines[0] ?? "";
  if (first.length <= 70 && !/[.!?]$/.test(first) && titleFamily(first)) return first;
  return hiring?.[1].trim();
}

function readTitle(text: string): string {
  const [first = ""] = readLines(text);
  return findTitle(text) ?? (first.length <= 70 ? first : "");
}

export function readYears(text: string): { min: number; max?: number } {
  const range = text.match(/(\d{1,2})\s*(?:\+\s*)?(?:to|[-–—])\s*(\d{1,2})\s*(?:\+\s*)?(?:years?|yrs?)/i);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const upTo = text.match(/(?:up to|maximum|max\.?)\s*(\d{1,2})\s*(?:years?|yrs?)/i);
  if (upTo) return { min: 0, max: Number(upTo[1]) };
  const atLeast = text.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)/i);
  if (atLeast) return { min: Number(atLeast[1]) };
  if (/\b(?:freshers?|entry level|recent graduates?|no experience (?:needed|required))\b/i.test(text)) return { min: 0, max: 1 };
  return { min: 0 };
}

function readSalary(text: string): number | undefined {
  const lpa = text.match(/(\d+(?:\.\d+)?)\s*(?:(?:to|[-–—])\s*(\d+(?:\.\d+)?)\s*)?(?:lpa|lakhs?(?:\s+per\s+annum)?|lacs?)\b/i);
  return lpa ? Number(lpa[2] ?? lpa[1]) : undefined;
}

const AT_ONCE = /\bimmediate(?:ly)?\s+(?:joiners?|joining|available)|\bavailable immediately|notice period\W{0,3}immediate/i;
export const wantsAtOnce = (text: string) => AT_ONCE.test(text);

export function readNotice(text: string): number | undefined {
  if (wantsAtOnce(text)) return 15;
  const before = text.match(/notice(?:\s+period)?[^\n\d]{0,30}(\d{1,3})\s*(days?|months?)/i);
  const after = text.match(/(\d{1,3})\s*(days?|months?)['’]?\s+notice/i);
  const match = before ?? after;
  if (!match) return undefined;
  return Number(match[1]) * (/month/i.test(match[2]) ? 30 : 1);
}

/** "Joining by 2 March", "Start date: 02/03/2027", "Date of joining 2nd March". A last day to apply is something else. */
const JOINING = /\b(?:join(?:ing|ers?)?|start(?:ing)?|doj|date of joining|hire|needed|required|on ?board(?:ing)?)(?:\s+(?:date|us|on|or|by|before|from|is|latest|no later than|not later than))*\s*[:|–—-]?\s*(?:on|by|before)?\s*$/i;
export const readJoinBy = (text: string, today?: Date) => findDate(text, JOINING, today)?.iso;

/** The job text with this joining date: in place of the one it names, or on a line of its own at the end. */
export function withJoinBy(text: string, iso: string): string {
  const named = findDate(text, JOINING);
  if (named?.iso === iso) return text;
  return named ? `${text.slice(0, named.from)}${sayFull(iso)}${text.slice(named.to)}` : `${text.trimEnd()}\n\nJoining by: ${sayFull(iso)}`;
}

export function jobFamily(title: string, skills: RequiredSkill[]): Family | undefined {
  const fromTitle = titleFamily(title);
  if (fromTitle) return fromTitle;
  const counts = new Map<Family, number>();
  for (const { id, need } of skills) {
    const { family } = getSkill(id);
    if (family !== "general") counts.set(family, (counts.get(family) ?? 0) + (need === "must" ? 2 : 1));
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Fields whose words also describe a company, as in "we are a logistics company". */
const COMPANY_WORDS: Family[] = ["product", "hr", "operations", "legal", "education", "healthcare", "hospitality", "core", "trades"];
const MOST_OTHER_WORDS = 3;

/** The skills a sentence asks for. One of the fields above counts for another kind of job only when the sentence says little else. */
function skillsAskedFor(sentence: string, field: Family | undefined): string[] {
  const ids = findSkills(sentence);
  const mayBeCompany = (id: string) => {
    const { family } = getSkill(id);
    return family !== "general" && family !== field && COMPANY_WORDS.includes(family);
  };
  if (!field || !ids.some(mayBeCompany)) return ids;

  let rest = sentence;
  for (const id of ids) {
    const span = locateSkill(id, rest);
    if (span) rest = `${rest.slice(0, span[0])} ${rest.slice(span[1])}`;
  }
  const otherWords = rest.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return otherWords <= MOST_OTHER_WORDS ? ids : ids.filter((id) => !mayBeCompany(id));
}

/** Turns a pasted job description into requirements the recruiter can correct. The title they gave wins over the one in the text. */
export function parseJob(text: string, title = readTitle(text)): JobRequirements {
  const lines = readLines(text);
  const field = titleFamily(title);
  const needs = new Map<string, RequiredSkill["need"]>();
  let niceSection = false;
  for (const line of lines) {
    if (NICE_HEADING.test(line)) niceSection = true;
    else if (HEADING.test(line) && line.endsWith(":")) niceSection = false;

    // Judge each sentence by itself, so one "a plus" does not soften the whole line.
    for (const sentence of line.split(/(?<=[.;!?])\s+/)) {
      const need = niceSection || NICE_INLINE.test(sentence) ? "nice" : "must";
      for (const id of skillsAskedFor(sentence, field)) {
        if (needs.get(id) !== "must") needs.set(id, need);
      }
    }
  }

  const skills = [...needs].map(([id, need]): RequiredSkill => ({ id, need, essential: false }));
  const years = readYears(text);
  return {
    title,
    family: jobFamily(title, skills),
    skills,
    minYears: years.min,
    maxYears: years.max,
    location: findCity(text),
    remote: /\b(?:fully remote|remote|work from home|wfh)\b/i.test(text) && !/\b(?:no|not)\s+(?:a\s+)?remote\b/i.test(text),
    maxSalaryLpa: readSalary(text),
    maxNoticeDays: readNotice(text),
    joinBy: readJoinBy(text),
    firmLimits: [],
    description: text,
  };
}
