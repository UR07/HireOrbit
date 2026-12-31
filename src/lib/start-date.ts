/** When someone could start: today plus the days of notice they still have to serve. */

/** How many days the timeline shows, about fourteen weeks. Ninety days is the longest usual notice in India. */
export const SPAN = 98;
/** A job that can wait longer stretches the timeline, up to this. */
const LONGEST_SPAN = 180;
export const NOTICE_CHOICES = [0, 15, 30, 60, 90];
export const LONGEST_NOTICE = 365;
/** Where the "needed by" date begins when the job does not say how long it can wait. */
export const USUAL_WAIT = 45;

const DAY = 86_400_000;

export function dayAfter(today: Date, days: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
}

/** Whole days between two dates. Rounding takes care of days that are an hour longer or shorter. */
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

/** "15 February". The year is added only when the day is so far away that it could be mistaken. */
export function sayDay(today: Date, days: number): string {
  return dayAfter(today, days).toLocaleDateString("en-IN", { day: "numeric", month: "long", ...(days > 300 && { year: "numeric" }) });
}

export const sayStart = (today: Date, notice: number) => (notice === 0 ? "Now" : sayDay(today, notice));

/** Undefined when the person has not said. */
export const inTime = (notice: number | undefined, needed: number) => (notice === undefined ? undefined : notice <= needed);

export function sayGap(notice: number, needed: number): string {
  const days = Math.abs(needed - notice);
  if (days === 0) return "Exactly on your date";
  return `${days} ${days === 1 ? "day" : "days"} ${notice < needed ? "before" : "after"} you need them`;
}

/** "5 of the 8 closest people can start by 15 February." */
export function sayHowMany(notices: (number | undefined)[], needed: number, date: string): string {
  const all = notices.length;
  const ready = notices.filter((notice) => inTime(notice, needed)).length;
  const silent = notices.filter((notice) => notice === undefined).length;
  const who = all === 1 ? "The closest person" : ready === 0 ? `None of the ${all} closest people` : ready === all ? `All ${all} closest people` : `${ready} of the ${all} closest people`;
  const can = all === 1 && ready === 0 ? "cannot" : "can";
  if (all === 1 && silent) return "The closest person has not said when they can start.";
  return `${who} ${can} start by ${date}.${silent ? ` ${silent} ${silent === 1 ? "has" : "have"} not said.` : ""}`;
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

const KEY = "hireorbit-notice";

/** People say when they could start before they sign in, and signing in leaves the page, so this device keeps it until then. */
export function savedNotice(): number | undefined {
  try {
    return readDays(localStorage.getItem(KEY) ?? "");
  } catch {
    return undefined;
  }
}

export function keepNotice(notice: number | undefined) {
  try {
    if (notice === undefined) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(notice));
  } catch {
    // Storage can be blocked. The date can also be chosen after signing in.
  }
}
