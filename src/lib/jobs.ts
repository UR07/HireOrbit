import { findFeeRequest } from "@/lib/accounts/recruiter-checks";
import { parseJob, readJoinBy, readNotice, wantsAtOnce } from "@/lib/matching/parse-job";
import { withoutContact } from "@/lib/matching/without-contact";
import { daysUntil, sayDay, todayInIndia } from "@/lib/start-date";

export type PublicJob = {
  id: string;
  title: string;
  text: string;
  company: string;
  website: string;
  /** An agency posted this for another company. */
  forClient: boolean;
  postedAt: string;
  openUntil: string;
};

export const SITE = "https://hireorbit.space";

const NO_SUCH_FUNCTION = "PGRST202";

/** Runs without anyone's session, so it only ever sees what a visitor may see. */
async function ask<T>(name: string, args: Record<string, unknown>): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  // Never cached, so a job is gone the moment it closes or its company is suspended.
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, { method: "POST", cache: "no-store", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (response.ok) return response.json();
  // The site can be published before the database update has been run.
  if ((await response.json().catch(() => undefined))?.code === NO_SUCH_FUNCTION) return null;
  throw new Error(`${name} answered ${response.status}`);
}

/** The posting form already refuses these jobs. This stops one that was sent around the form. */
const isSafe = ({ title, text }: PublicJob) => !findFeeRequest(`${title}\n${text}`);

/** Phone numbers and emails come out, so candidates answer here, where they see who opened their details. */
const forEveryone = (job: PublicJob): PublicJob => ({ ...job, title: withoutContact(job.title), text: withoutContact(job.text) });

export async function openJobs(): Promise<PublicJob[]> {
  return ((await ask<PublicJob[]>("open_jobs", {})) ?? []).filter(isSafe).map(forEveryone);
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function openJob(id: string): Promise<PublicJob | undefined> {
  const job = UUID.test(id) ? await ask<PublicJob>("open_job", { job: id }) : null;
  return job && isSafe(job) ? forEveryone(job) : undefined;
}

const linesOf = (text: string) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const about = (text: string, topic: RegExp) => linesOf(text).filter((line) => topic.test(line)).join("\n");

export type JobFacts = { city?: string; remote: boolean; experience?: string; salary?: string };

/** City, experience and pay, read only from lines that are clearly about them. "Used by 10 lakh people" is not a salary. */
export function factsOf({ title, text }: Pick<PublicJob, "title" | "text">): JobFacts {
  const { location: city, remote } = parseJob(text, title);
  const { minYears, maxYears } = parseJob(about(text, /\bexperience\b|\bfreshers?\b|\d\s*(?:to|[-–—])\s*\d{1,2}\s*\+?\s*(?:years?|yrs?)\b/i), title);
  const { maxSalaryLpa } = parseJob(about(text, /\b(?:salary|ctc|lpa|package|compensation)\b|\d\s*lpa\b/i), title);
  const experience = maxYears !== undefined ? (maxYears <= 1 ? "Freshers welcome" : `${minYears} to ${maxYears} years`) : minYears > 0 ? `${minYears} years or more` : undefined;
  return { city, remote, experience, salary: maxSalaryLpa ? `Up to ${maxSalaryLpa} LPA` : undefined };
}

/** The facts in one line, such as "Pune or remote · 0 to 2 years · Up to 7 LPA". */
export function factLine(job: PublicJob): string {
  const { city, remote, experience, salary } = factsOf(job);
  return [[city, remote && (city ? "remote" : "Remote")].filter(Boolean).join(" or "), experience, salary].filter(Boolean).join(" · ");
}

/** Days until the joining date the job names. Undefined when it names none, or one that has passed. */
function daysToJoin({ text }: Pick<PublicJob, "text">, today: Date): number | undefined {
  const days = daysUntil(today, readJoinBy(text, today));
  return days !== undefined && days >= 0 ? days : undefined;
}

/** How many days this job can wait for someone. A joining date says it best. Undefined when it does not say. */
export const canWait = (job: Pick<PublicJob, "text">, today = todayInIndia()) => daysToJoin(job, today) ?? (wantsAtOnce(job.text) ? 0 : readNotice(job.text));

export function sayWait(job: Pick<PublicJob, "text">, today = todayInIndia()): string | undefined {
  const joining = daysToJoin(job, today);
  if (joining !== undefined) return `Joining by ${sayDay(today, joining)}`;
  const days = canWait(job, today);
  return days === undefined ? undefined : days === 0 ? "Needs someone at once" : `Can wait ${days} days`;
}

export type Block = { heading: string } | { lines: string[] };

/** The description as headings and lines. The first line often repeats the title, so it is left out. */
export function blocksOf({ title, text }: Pick<PublicJob, "title" | "text">): Block[] {
  const lines = linesOf(text);
  if (lines.length > 1 && lines[0].toLowerCase() === title.trim().toLowerCase()) lines.shift();
  const blocks: Block[] = [];
  for (const line of lines) {
    const last = blocks.at(-1);
    if (line.length <= 60 && line.endsWith(":")) blocks.push({ heading: line.slice(0, -1) });
    else if (last && "lines" in last) last.lines.push(line);
    else blocks.push({ lines: [line] });
  }
  return blocks;
}

/** Jobs that hold every word someone typed. */
export function searchJobs(jobs: PublicJob[], query: string): PublicJob[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return jobs.filter(({ title, company, text }) => {
    const all = `${title} ${company} ${text}`.toLowerCase();
    return words.every((word) => all.includes(word));
  });
}

export const formatDay = (date: string) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const FULLY_REMOTE = /\b(?:fully|100%|completely|permanent(?:ly)?)\s+(?:remote|work from home|wfh)\b/i;
const INDIA = { "@type": "Country", name: "IN" };

/**
 * What Google's job search reads. It needs a real place, so a job without a clear one gets none.
 * The salary is left out because it is read from free text, and a wrong one here can get the site penalised.
 */
export function jobPosting(job: PublicJob) {
  const { city } = factsOf(job);
  const remote = FULLY_REMOTE.test(job.text);
  if (!city && !remote) return undefined;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: linesOf(job.text).map((line) => `<p>${escapeHtml(line)}</p>`).join(""),
    datePosted: job.postedAt,
    validThrough: job.openUntil,
    identifier: { "@type": "PropertyValue", name: "HireOrbit", value: job.id },
    // Google asks for this word when an agency does not name the employer.
    hiringOrganization: { "@type": "Organization", ...(job.forClient ? { name: "confidential" } : { name: job.company, sameAs: `https://${job.website}` }) },
    ...(remote
      ? { jobLocationType: "TELECOMMUTE", applicantLocationRequirements: INDIA }
      : { jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: city, addressCountry: "IN" } } }),
  };
}
