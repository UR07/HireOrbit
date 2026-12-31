/** When someone could start: after the notice they still have to serve, or after a last working day they already know. */

/** How many days the timeline shows, about fourteen weeks. Ninety days is the longest usual notice in India. */
export const SPAN = 98;
/** A job that can wait longer stretches the timeline, up to this. */
const LONGEST_SPAN = 180;
export const NOTICE_CHOICES = [0, 15, 30, 60, 90];
export const LONGEST_NOTICE = 365;
/** Where the "hire by" date begins when the job does not say how long it can wait. */
export const USUAL_WAIT = 45;

const DAY = 86_400_000;

export function dayAfter(today: Date, days: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
}

/** Whole days between two dates. Rounding takes care of days that are an hour longer or shorter. */
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

/** "2 March 2027", for a job post that people read for weeks. */
export const sayFull = (iso: string) => readIso(iso)!.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** "2027-02-14", the form a date box gives and the form dates are kept in. */
export const isoOf = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
export const isoAfter = (today: Date, days: number) => isoOf(dayAfter(today, days));

/** Only a day that is on the calendar, so 30 February is not one. */
export function readIso(value: unknown): Date | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return isoOf(date) === value ? date : undefined;
}

/** Days from today until a kept date. Below zero once it has passed. */
export function daysUntil(today: Date, iso: string | undefined): number | undefined {
  const date = readIso(iso);
  return date && daysBetween(dayAfter(today, 0), date);
}

/** Today in India, for pages the server draws. */
export const todayInIndia = () => readIso(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))!;

/** "15 February". The year is added only when the day is so far away that it could be mistaken. */
export function sayDay(today: Date, days: number): string {
  return dayAfter(today, days).toLocaleDateString("en-IN", { day: "numeric", month: "long", ...(days > 300 && { year: "numeric" }) });
}

export const sayStart = (today: Date, notice: number) => (notice === 0 ? "Now" : sayDay(today, notice));
export const sayDate = (today: Date, iso: string) => sayDay(today, daysUntil(today, iso)!);

/** How the notice could end earlier: a new company pays for the days left, or the employer agrees. `cut` is the days that fall away. */
export type Sooner = { how: "buyout" | "agreed"; cut: number };

/**
 * The parts of a profile that say when someone could start. Someone who has not resigned yet gives days of notice.
 * Someone who has gives their last working day, and `noticeDays` is then counted from it, so the date does not move.
 */
export type Start = { noticeDays?: number; lastDay?: string; sooner?: Sooner };

function readSooner(value: unknown): Sooner | undefined {
  const { how, cut } = (value ?? {}) as Record<string, unknown>;
  return (how === "buyout" || how === "agreed") && Number.isInteger(cut) && (cut as number) > 0 && (cut as number) <= LONGEST_NOTICE ? { how, cut: cut as number } : undefined;
}

/** Reads what was stored. Someone else may have written it, so every part is checked. */
export function readStart(value: unknown, today = new Date()): Start {
  const { noticeDays, lastDay, sooner } = (value ?? {}) as Record<string, unknown>;
  const left = daysUntil(today, lastDay as string);
  if (left !== undefined && left < LONGEST_NOTICE) return { noticeDays: Math.max(0, left + 1), lastDay: lastDay as string, sooner: readSooner(sooner) };
  const known = typeof noticeDays === "number" && Number.isFinite(noticeDays) && noticeDays >= 0;
  return known ? { noticeDays, sooner: readSooner(sooner) } : {};
}

/** The earliest day they named. Undefined when the notice cannot get shorter. */
export const soonest = ({ noticeDays, sooner }: Start) => (noticeDays && sooner ? Math.max(0, noticeDays - sooner.cut) : undefined);

export const sayHow = ({ how }: Sooner) => (how === "buyout" ? "if the notice is bought out" : "if the employer agrees");

/** "16 January, if the notice is bought out" */
export function sayEarly(today: Date, person: Start): string | undefined {
  const early = soonest(person);
  return early === undefined ? undefined : `${early === 0 ? "now" : sayDay(today, early)}, ${sayHow(person.sooner!)}`;
}

/** "maybe" when they are in time only with a shorter notice. Undefined when the person has not said. */
export function inTime(person: Start, needed: number): boolean | "maybe" | undefined {
  if (person.noticeDays === undefined) return undefined;
  if (person.noticeDays <= needed) return true;
  const early = soonest(person);
  return early !== undefined && early <= needed ? "maybe" : false;
}

export function sayGap(notice: number, needed: number): string {
  const days = Math.abs(needed - notice);
  if (days === 0) return "Exactly on your date";
  return `${days} ${days === 1 ? "day" : "days"} ${notice < needed ? "before" : "after"} you need them`;
}

/** "5 of the 8 closest people can start by 15 February." */
export function sayHowMany(people: Start[], needed: number, date: string): string {
  const all = people.length;
  const answers = people.map((person) => inTime(person, needed));
  const count = (answer: (typeof answers)[number]) => answers.filter((given) => given === answer).length;
  const [ready, maybe, silent] = [count(true), count("maybe"), count(undefined)];
  const who = all === 1 ? "The closest person" : ready === 0 ? `None of the ${all} closest people` : ready === all ? `All ${all} closest people` : `${ready} of the ${all} closest people`;
  const can = all === 1 && ready === 0 ? "cannot" : "can";
  if (all === 1 && silent) return "The closest person has not said when they can start.";
  const more = maybe ? ` ${all === 1 ? "They" : ready ? `${maybe} more` : maybe} could with a shorter notice.` : "";
  return `${who} ${can} start by ${date}.${more}${silent ? ` ${silent} ${silent === 1 ? "has" : "have"} not said.` : ""}`;
}

export const spanFor = (needed: number) => Math.min(Math.max(SPAN, needed), LONGEST_SPAN);

/** Where a day sits on the timeline, from 0 to 1. */
export const placeOf = (days: number, span = SPAN) => Math.min(Math.max(days, 0), span) / span;

/** The first day of each month on the timeline. One that would touch "Today" or the right edge is left out. */
export function monthsOn(today: Date, span = SPAN): { name: string; at: number }[] {
  const months: { name: string; at: number }[] = [];
  for (let step = 1; ; step++) {
    const first = new Date(today.getFullYear(), today.getMonth() + step, 1);
    const days = daysBetween(dayAfter(today, 0), first);
    if (days > span * 0.94) return months;
    if (days >= span * 0.1) months.push({ name: first.toLocaleDateString("en-IN", { month: "short" }), at: days / span });
  }
}

/** The next three middles of a month, for the choice on the home page. One that is less than a week away is no help. */
export function nextDates(today: Date): number[] {
  const first = daysBetween(dayAfter(today, 0), new Date(today.getFullYear(), today.getMonth(), 15)) >= 7 ? 0 : 1;
  return [0, 1, 2].map((month) => daysBetween(dayAfter(today, 0), new Date(today.getFullYear(), today.getMonth() + first + month, 15)));
}

/** Reads the days from a box. Undefined when it is empty or not a sensible number. */
export function readDays(value: string): number | undefined {
  const days = Number(value);
  return value.trim() !== "" && Number.isInteger(days) && days >= 0 && days <= LONGEST_NOTICE ? days : undefined;
}

/** What stands in the boxes: days of notice ("45") or a last working day ("2027-02-14"), and in how many days they could start with a shorter notice. */
export type StartDraft = { said: string; sooner?: { how: Sooner["how"]; days: string } };

/** A last working day that has passed no longer matters, because they can start at once. */
export function draftOf(person: Start): StartDraft {
  const { noticeDays, lastDay, sooner } = person;
  const early = soonest(person);
  return { said: (noticeDays && lastDay) || (noticeDays?.toString() ?? ""), sooner: sooner && early !== undefined ? { how: sooner.how, days: String(early) } : undefined };
}

/** A date box gives a date, even a year of "0002" while someone is still typing. */
const isDate = (said: string) => /^\d{4,}-\d{2}-\d{2}$/.test(said);

/** What is wrong with a draft. An empty one is fine, because people may leave their date out. */
export function checkStart({ said, sooner }: StartDraft, today = new Date()): { said?: string; sooner?: string } {
  if (isDate(said)) {
    if (!(Math.abs(daysUntil(today, said) ?? Infinity) < LONGEST_NOTICE)) return { said: "Pick a day less than a year from today." };
  } else if (said.trim() && readDays(said) === undefined) return { said: `Enter whole days, from 0 to ${LONGEST_NOTICE}.` };
  const { noticeDays } = readStart(isDate(said) ? { lastDay: said } : { noticeDays: readDays(said) }, today);
  if (!sooner || !noticeDays) return {};
  const days = readDays(sooner.days);
  return days === undefined || days >= noticeDays ? { sooner: `Enter fewer than ${noticeDays} days.` } : {};
}

/** The draft as it is stored. Empty when something in it is wrong. The days that fall away are kept, so this stays right while a notice runs down. */
export function startFrom(draft: StartDraft, today = new Date()): Start {
  const { said, sooner } = draft;
  const wrong = checkStart(draft, today);
  if (wrong.said) return {};
  const start = readStart(isDate(said) ? { lastDay: said } : { noticeDays: readDays(said) }, today);
  return start.noticeDays && sooner && !wrong.sooner ? { ...start, sooner: { how: sooner.how, cut: start.noticeDays - readDays(sooner.days)! } } : start;
}

const KEY = "hireorbit-notice";

/** People say when they could start before they sign in, and signing in leaves the page, so this device keeps it until then. */
export function savedStart(): Start | undefined {
  try {
    const start = readStart(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return start.noticeDays === undefined ? undefined : start;
  } catch {
    return undefined;
  }
}

export function keepStart(start: Start | undefined) {
  try {
    if (start === undefined) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(start));
  } catch {
    // Storage can be blocked. The date can also be chosen after signing in.
  }
}

const DATES_KEY = "hireorbit-hire-by";

function hireByDates(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(DATES_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** The day a recruiter picked for a posted job. This device keeps it, so it is still there tomorrow. A day that has passed is forgotten. */
export function savedHireBy(job: string): string | undefined {
  const day = hireByDates()[job];
  return (daysUntil(new Date(), day) ?? -1) < 0 ? undefined : day;
}

/** Keeps the day for one job. `open` names every open job, so the day of a closed one does not stay behind. */
export function keepHireBy(open: string[], job: string, day: string) {
  try {
    localStorage.setItem(DATES_KEY, JSON.stringify(Object.fromEntries(Object.entries({ ...hireByDates(), [job]: day }).filter(([id]) => open.includes(id)))));
  } catch {
    // Without storage the day lasts until the page closes.
  }
}
