import { dayAfter, isoOf, readIso } from "@/lib/start-date";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY = "(\\d{1,2})(?:st|nd|rd|th)?";
/** "2 March 2027", "2nd of March", "March 2, 2027", "02/03/2027" with the day first as in India, and "2027-03-02". */
const DATE = new RegExp([`\\b(\\d{4})-(\\d{2})-(\\d{2})\\b`, `\\b${DAY}\\s*(?:of\\s+)?${MONTH}\\b\\.?(?:,?\\s*(\\d{4})\\b)?`, `\\b${MONTH}\\.?\\s+${DAY}\\b(?!\\s*(?:lpa|lakhs?|years?|days?))(?:,?\\s*(\\d{4})\\b)?`, `\\b(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4}|\\d{2})\\b`].join("|"), "gi");

const LABEL_REACH = 60;

export type FoundDate = { iso: string; /** Where the date stands in the text. */ from: number; to: number };

/** Without a year the nearest such day is meant, so "by 5 January" written in December is next month. */
function nearest(month: number, day: number, today: Date): string | undefined {
  const near = [-1, 0, 1].map((add) => readIso(isoFrom(today.getFullYear() + add, month, day))).filter((date) => date !== undefined);
  const distance = (date: Date) => Math.abs(date.getTime() - dayAfter(today, 0).getTime());
  const [first] = near.sort((a, b) => distance(a) - distance(b));
  return first && isoOf(first);
}

const isoFrom = (year: number, month: number, day: number) => [year, month, day].map((part) => String(part).padStart(2, "0")).join("-");
const monthOf = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;

/** The first date in the text that follows words such as "last working day". `label` must match right up to the date. */
export function findDate(text: string, label: RegExp, today = new Date()): FoundDate | undefined {
  for (const match of text.matchAll(DATE)) {
    const line = text.slice(text.lastIndexOf("\n", match.index - 1) + 1, match.index);
    // Anyone can post a text full of spaces, so the label is only looked for close to the date.
    if (!label.test(line.slice(-LABEL_REACH))) continue;
    const [, y1, m1, d1, d2, month2, y2, month3, d3, y3, d4, m4, y4] = match;
    const [year, month, day] = y1 ? [y1, Number(m1), d1] : month2 ? [y2, monthOf(month2), d2] : month3 ? [y3, monthOf(month3), d3] : [y4.length === 2 ? `20${y4}` : y4, Number(m4), d4];
    const iso = year ? isoFrom(Number(year), month, Number(day)) : nearest(month, Number(day), today);
    if (readIso(iso)) return { iso: iso!, from: match.index, to: match.index + match[0].trimEnd().length };
  }
  return undefined;
}
