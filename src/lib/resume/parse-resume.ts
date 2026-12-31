import type { Candidate, Project, Role } from "@/lib/matching/types";
import { readNotice } from "@/lib/matching/parse-job";
import { findDate } from "@/lib/matching/read-date";
import { findCity, titleFamily } from "@/lib/matching/vocabulary";
import { readStart } from "@/lib/start-date";

type Section = "top" | "summary" | "experience" | "internships" | "projects" | "skills" | "education" | "certificates" | "other";

const HEADINGS: [Section, RegExp][] = [
  ["summary", /^(?:professional |career |profile )?(?:summary|objective|profile|about me|about)$/],
  ["internships", /^internships?(?: experience)?$/],
  ["experience", /^(?:(?:work|professional|employment|career|relevant) )?(?:experience|history|employment)$/],
  ["projects", /^(?:(?:academic|personal|key|selected|college) )?projects?(?: work)?$/],
  ["skills", /^(?:(?:technical|key|core|professional) )?(?:skills?|competencies|skill set)(?: (?:and|&) (?:tools|technologies))?$|^languages(?: known)?$|^(?:tools|technologies)(?: (?:and|&) \w+)?$/],
  ["education", /^(?:education|academics?|academic (?:background|details|qualifications?)|qualifications?|educational qualifications?)$/],
  ["certificates", /^(?:certifications?|certificates?|courses|training)(?: (?:and|&) \w+)?$/],
  ["other", /^(?:hobbies|interests|achievements|awards|declaration|references|personal details|publications|volunteering)$/],
];

function headingOf(line: string): Section | undefined {
  const plain = line.toLowerCase().replace(/[:\-–—_|]+$/, "").trim();
  return HEADINGS.find(([, pattern]) => pattern.test(plain))?.[0];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DATE = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*['’]?|\d{1,2}[/.])?\s*(?:19|20)\d{2}`;
const DATE_RANGE = new RegExp(String.raw`\(?(${DATE})\s*(?:[-–—]+|to|until)\s*(${DATE}|present|current|now|till date|to date|ongoing)\)?`, "i");

/** "Last working day: 14 Feb 2027", "LWD 14/02/2027", "serving notice till 14 February". */
const LAST_DAY = /\b(?:last working (?:day|date)|lwd|notice(?: period)? (?:ends?|till|until|up ?to)|(?:serving|on)(?: my)? notice(?: period)?)(?:\s+(?:is|on|till|until|ends?|up ?to))*\s*[:|(–—-]?\s*$/i;

/** Months since year zero. A bare year starts in January and ends in December. */
function toMonths(text: string, end: boolean, today: Date): number {
  const value = text.toLowerCase();
  const year = value.match(/(?:19|20)\d{2}/);
  if (!year) return today.getFullYear() * 12 + today.getMonth() + 1;
  const named = MONTHS.findIndex((month) => value.trim().startsWith(month));
  const numbered = value.match(/(\d{1,2})[/.]\s*(?:19|20)\d{2}/);
  const month = named >= 0 ? named : numbered ? Math.min(12, Math.max(1, Number(numbered[1]))) - 1 : end ? 11 : 0;
  return Number(year[0]) * 12 + month + (end ? 1 : 0);
}

type Span = { from: number; to: number };

/** Total time covered, counting overlapping jobs once. */
function coveredMonths(spans: Span[]): number {
  let total = 0;
  let reached = -Infinity;
  for (const { from, to } of [...spans].sort((a, b) => a.from - b.from)) {
    total += Math.max(0, to - Math.max(from, reached));
    reached = Math.max(reached, to);
  }
  return total;
}

const BULLET = /^[\s•·▪●◦○*\-–—]+/;
const clean = (line: string) => line.replace(BULLET, "").trim();
const isBullet = (line: string) => /^\s*[•·▪●◦○*\-–—]\s*\S/.test(line);

/** Separates the job title from the employer, so the employer cannot affect a score. */
function splitHeading(heading: string): { title: string; company?: string } {
  const parts = heading.split(/\s*(?:[,|]|\s[-–—]\s|\bat\b)\s*/).filter(Boolean);
  const isTitle = (part: string) => titleFamily(part) !== undefined || /\b(?:intern|trainee|manager|lead|executive|associate|officer|assistant)\b/i.test(part);
  const at = Math.max(0, parts.findIndex(isTitle));
  return { title: parts[at] ?? "Role", company: parts.filter((_, index) => index !== at).join(", ") || undefined };
}

function readRoles(lines: string[], internships: boolean, today: Date): { roles: Role[]; spans: Span[] } {
  const roles: Role[] = [];
  const spans: Span[] = [];
  let pending: string[] = [];
  for (const line of lines) {
    const range = line.match(DATE_RANGE);
    if (range && !(isBullet(line) && line.length > 120)) {
      const from = toMonths(range[1], false, today);
      const to = Math.min(toMonths(range[2], true, today), today.getFullYear() * 12 + today.getMonth() + 1);
      const sameLine = clean(line.replace(DATE_RANGE, " ")).replace(/[\s|,()–—-]+$/, "").trim();
      // Titles sit on the date line or on the one or two short lines above it. When the
      // date line already has one, the lines above belong to the previous job.
      if (titleFamily(sameLine)) roles.at(-1)?.lines.push(...pending.splice(0));
      const { title, company } = splitHeading([...pending, sameLine].filter(Boolean).join(", "));
      const internship = internships || /\bintern(?:ship)?\b|\btrainee\b/i.test(title);
      roles.push({ title, company, years: Math.max(0, to - from) / 12, internship, lines: [] });
      if (!internship && to > from) spans.push({ from, to });
      pending = [];
      continue;
    }
    const shortTitle = !isBullet(line) && line.length <= 70 && !/[.;]$/.test(line);
    if (shortTitle) {
      pending.push(clean(line));
      if (pending.length > 2) {
        const [oldest] = pending.splice(0, 1);
        roles.at(-1)?.lines.push(oldest);
      }
    } else {
      const last = roles.at(-1);
      if (last) last.lines.push(...pending, clean(line));
      else roles.push({ title: pending.join(", ") || "Role", years: 0, internship: internships, lines: [clean(line)] });
      pending = [];
    }
  }
  roles.at(-1)?.lines.push(...pending);
  return { roles, spans };
}

function readProjects(lines: string[]): Project[] {
  const projects: Project[] = [];
  for (const line of lines) {
    const startsProject = !isBullet(line) && line.length <= 90 && !/[.;]$/.test(line);
    if (startsProject || projects.length === 0) projects.push({ title: clean(line), lines: [] });
    else projects.at(-1)!.lines.push(clean(line));
  }
  return projects;
}

/** Joins the second half of a sentence that the page wrapped onto a new line. */
function joinWrapped(lines: string[]): string[] {
  const joined: string[] = [];
  for (const line of lines) {
    const previous = joined.at(-1);
    if (previous && previous.length > 60 && /^\p{Ll}/u.test(line) && !/[.;:]$/.test(previous)) joined[joined.length - 1] = `${previous} ${line}`;
    else joined.push(line);
  }
  return joined;
}

function readName(lines: string[], fileName: string): string {
  const line = lines.slice(0, 5).find((text) => {
    const words = text.split(/\s+/);
    return words.length <= 5 && /^[\p{L}\s.'’-]+$/u.test(text) && !/resume|curriculum|vitae/i.test(text) && !headingOf(text);
  });
  if (line) return line === line.toUpperCase() ? line.toLowerCase().replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase()) : line;
  return fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
}

/** Keeps the college apart from the course, so only the course can affect a score. */
function readCourse(line: string): Candidate["courses"][number] {
  const isCollege = (part: string) => /\b(?:college|university|institute|school|academy|vidyalaya|iit|nit|iiit|bits)\b/i.test(part);
  const parts = clean(line).split(/\s*(?:[,|]|\s[-–—]\s|\bfrom\b|\bat\b)\s*/).filter(Boolean);
  return {
    name: parts.filter((part) => !isCollege(part)).join(", "),
    institution: parts.filter(isCollege).join(", ") || undefined,
  };
}

function readContact(text: string, links: string[]): Candidate["contact"] {
  const contact: Candidate["contact"] = {};
  const email = text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/);
  const phone = text.match(/(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/);
  // A link is complete, while its text can be only the word LinkedIn or break across two lines.
  const linkedin = [...links, text.replace(/(linkedin\.com\/in\/[\w%-]*-)\r?\n(?=\w)/gi, "$1")].map((source) => source.match(/linkedin\.com\/in\/([\w%-]+)/i)).find(Boolean);
  if (email) contact.email = email[0];
  if (phone) contact.phone = phone[0].trim();
  if (linkedin) contact.linkedin = `https://www.linkedin.com/in/${linkedin[1]}`;
  return contact;
}

export function parseResume(text: string, fileName: string, id: string, { links = [], today = new Date() }: { links?: string[]; today?: Date } = {}): Candidate {
  const lines = joinWrapped(text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean));
  const sections: Record<Section, string[]> = {
    top: [], summary: [], experience: [], internships: [], projects: [], skills: [], education: [], certificates: [], other: [],
  };
  let section: Section = "top";
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) section = heading;
    else sections[section].push(line);
  }

  const work = readRoles(sections.experience, false, today);
  const internships = readRoles(sections.internships, true, today);
  const spans = work.spans;
  const claimed = [...sections.top, ...sections.summary].join("\n").match(/(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)/i);
  const yearsExperience = spans.length ? coveredMonths(spans) / 12 : claimed ? Number(claimed[1]) : 0;

  const roles = [...work.roles, ...internships.roles];
  const known = roles.length || sections.projects.length || sections.skills.length;
  if (!known) {
    // No headings were recognised, so keep the whole text as evidence.
    roles.push({ title: "Resume text", years: yearsExperience, internship: false, lines: lines.slice(1).map(clean) });
  }

  const top = sections.top.join("\n");
  return {
    id,
    source: "upload",
    fileName,
    name: readName(sections.top, fileName),
    yearsExperience: Math.round(yearsExperience * 10) / 10,
    location: findCity(top),
    willingToRelocate: /\b(?:willing|open|ready) to relocat/i.test(text) || undefined,
    roles,
    projects: readProjects(sections.projects),
    skills: [...sections.skills, ...sections.summary].map(clean),
    courses: sections.education.map(readCourse).filter(({ name }) => name),
    certificates: sections.certificates.map(clean),
    ...readStart({ noticeDays: readNotice(text), lastDay: findDate(text, LAST_DAY, today)?.iso }, today),
    contact: readContact(text, links),
  };
}
