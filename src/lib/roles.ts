import { JOB_ROLES, KIND_NAMES, type JobKind, type JobRole } from "@/data/job-roles";
import { getSkill } from "@/lib/matching/skills";
import type { Family } from "@/lib/matching/types";

export type RoleSuggestion = { title: string; kind: JobKind; description: string; note: string; /** The recruiter's own title, not one from the list. */ own?: true; /** False when we have no ready description for this title. */ ready: boolean };

/** What people type for a title, and the words our titles use for it. */
const ALSO_TYPED: [typed: string, title: string][] = [
  ["qa", "quality assurance"], ["hr", "human resources"], ["sde", "software engineer"], ["swe", "software engineer"], ["sre", "site reliability engineer"],
  ["dba", "database administrator"], ["bde", "business development executive"], ["bda", "business development associate"], ["ba", "business analyst"],
  ["pm", "product manager"], ["pm", "project manager"], ["ai", "artificial intelligence"], ["ml", "machine learning"], ["ca", "chartered accountant"],
  ["cs", "company secretary"], ["cto", "chief technology officer"], ["ceo", "chief executive officer"], ["cfo", "chief financial officer"], ["coo", "chief operating officer"],
  ["cmo", "chief marketing officer"], ["ea", "executive assistant"], ["pa", "personal assistant"], ["mr", "medical representative"], ["po", "bank probationary officer"],
  ["rmo", "resident medical officer"], ["vet", "veterinary doctor"], ["get", "graduate engineer trainee"], ["bpo", "call centre"], ["customer care", "customer support"],
  ["watchman", "security guard"], ["gunman", "security guard"], ["fireman", "fire officer"], ["office boy", "office assistant"], ["peon", "office assistant"], ["pantry boy", "office assistant"],
  ["delivery boy", "delivery executive"], ["salesman", "retail sales associate"], ["saleswoman", "retail sales associate"], ["salesgirl", "retail sales associate"],
  ["ward boy", "patient care attendant"], ["aaya", "patient care attendant"], ["bell boy", "guest service associate"], ["air hostess", "cabin crew"], ["waitress", "restaurant server"],
  ["maid", "domestic helper"], ["maid", "housekeeper"], ["mali", "gardener"], ["darzi", "tailor"], ["headmaster", "school principal"], ["headmistress", "school principal"],
];

/** Words that say how senior a job is, with the years they usually mean. */
const LEVELS: Record<string, { name: string; years: string; after?: boolean }> = {
  senior: { name: "Senior", years: "5 to 8" },
  sr: { name: "Senior", years: "5 to 8" },
  junior: { name: "Junior", years: "0 to 2" },
  jr: { name: "Junior", years: "0 to 2" },
  trainee: { name: "Trainee", years: "0 to 1" },
  fresher: { name: "", years: "0 to 1" },
  intern: { name: "intern", years: "0 to 1", after: true },
};

const wordsIn = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{M}\p{N}+#]+/gu) ?? [];
const plain = (text: string) => wordsIn(text).join(" ");

type Entry = {
  title: string;
  plain: string;
  words: string[];
  /** Short forms and everyday names for the same job. */
  typed: string[];
  kind: JobKind;
  group: string;
  family: Family;
  role: JobRole;
  /** The role's own title, not one of its other names. */
  main: boolean;
};

const ENTRIES: Entry[] = (Object.keys(JOB_ROLES) as JobKind[]).flatMap((kind) =>
  JOB_ROLES[kind].flatMap(({ group, family, roles }) =>
    roles.flatMap((role) =>
      [role[0], ...role[4].split(", ").filter(Boolean)].map((title, index) => {
        const name = plain(title);
        const typed = ALSO_TYPED.filter(([, full]) => ` ${name} `.includes(` ${full} `)).flatMap(([short]) => wordsIn(short));
        const full = ALSO_TYPED.filter(([short]) => wordsIn(name).includes(short)).flatMap(([, words]) => wordsIn(words));
        return { title, plain: name, words: wordsIn(title), typed: [...typed, ...full], kind, group, family, role, main: index === 0 };
      }),
    ),
  ),
);

export const JOB_TITLES: Pick<Entry, "title" | "kind" | "group" | "family" | "role" | "main">[] = ENTRIES;

const byName = new Map([...ENTRIES].reverse().map((entry) => [entry.plain, entry]));

function splitLevel(text: string) {
  const words = wordsIn(text);
  const found = words.find((word) => word in LEVELS);
  const rest = words.filter((word) => !(word in LEVELS)).join(" ");
  return found && rest ? { level: LEVELS[found], rest } : { rest: words.join(" ") };
}

function listed(title: string): Entry | undefined {
  return byName.get(plain(title)) ?? byName.get(splitLevel(title).rest);
}

/** The longest listed title inside a longer one, as in "Java developer for payments". One word is not enough, since "Cook" is also a surname. */
function listedInside(title: string): Entry | undefined {
  const text = ` ${plain(title)} `;
  return ENTRIES.filter(({ plain: name, words }) => words.length > 1 && text.includes(` ${name} `)).sort((a, b) => b.plain.length - a.plain.length)[0];
}

export const listedFamily = (title: string): Family | undefined => listed(title)?.family;
export const familyInside = (title: string): Family | undefined => listedInside(title)?.family;
export const listedKind = (title: string): JobKind | undefined => (listed(title) ?? listedInside(title))?.kind;

const names = (ids: string) => ids.split(" ").map((id) => getSkill(id).name).join("\n");

/** A short job description to start from. City and salary are left for the recruiter to add. */
export function describeRole(title: string, role?: JobRole, level?: string): string {
  const years = level ?? role?.[5] ?? "0 to 3";
  const freshers = years.startsWith("0") ? "\nFreshers can apply" : "";
  const start = `${title}\n\nWhat you will do:\n${role?.[1] ?? ""}\n\nWhat you need:\n${years} years of experience${freshers}\n`;
  return role ? `${start}${names(role[2])}\n\nNice to have:\n${names(role[3])}` : start;
}

const skillWords = new Map<string, string[]>();
function wordsForSkill(id: string): string[] {
  if (!skillWords.has(id)) skillWords.set(id, wordsIn([getSkill(id).name, ...getSkill(id).aliases].join(" ")));
  return skillWords.get(id)!;
}

type Hit = { entry: Entry; order: number[]; skill?: string };

/** How well a title answers what was typed. Every typed word must be in the title, or be a skill the job uses. */
function match(entry: Entry, typed: string[]): Hit | undefined {
  const query = typed.join(" ");
  const starts = (words: string[], word: string) => words.some((candidate) => candidate.startsWith(word));
  const joined = entry.words.some((_, index) => entry.words.slice(index).join("").startsWith(typed.join("")));
  let level = entry.plain === query ? 0 : entry.plain.startsWith(query) ? 1 : 2;
  let skill: string | undefined;
  if (!joined) {
    for (const word of typed) {
      if (starts(entry.words, word)) continue;
      if (starts(entry.typed, word)) {
        level = Math.max(level, 3);
        continue;
      }
      if (!entry.main || word.length < 2) return undefined;
      const [, , must, nice] = entry.role;
      const inMust = must.split(" ").find((id) => starts(wordsForSkill(id), word));
      const found = inMust ?? nice.split(" ").find((id) => starts(wordsForSkill(id), word));
      if (!found) return undefined;
      level = Math.max(level, inMust ? 4 : 5);
      skill = found;
    }
  }
  const whole = typed.every((word) => entry.words.includes(word) || entry.typed.includes(word));
  return { entry, skill, order: [level === 0 ? 0 : 1, level > 3 ? level : 0, whole ? 0 : 1, level, entry.main ? 0 : 1] };
}

function hitsFor(typed: string[]): Hit[] {
  return ENTRIES.flatMap((entry) => match(entry, typed) ?? []).sort((a, b) => {
    const at = a.order.findIndex((value, index) => value !== b.order[index]);
    return at < 0 ? 0 : a.order[at] - b.order[at];
  });
}

/** The number of letters to change, add or remove to turn one word into the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const KNOWN_WORDS = [...new Set(ENTRIES.flatMap(({ words }) => words))].filter((word) => word.length > 3);

/** Puts right a small spelling slip, as in "acountant". The word may still be half typed. */
function respell(word: string): string {
  if (word.length < 4 || KNOWN_WORDS.some((known) => known.startsWith(word))) return word;
  const allowed = word.length < 8 ? 1 : 2;
  let best = { word, off: allowed + 0.6 };
  for (const known of KNOWN_WORDS) {
    for (const length of [word.length - 1, word.length, word.length + 1]) {
      // People rarely miss the first letter, so "acount" means "account" and not "counter".
      const off = distance(word, known.slice(0, length)) + (known[0] === word[0] ? 0 : 0.5);
      if (off < best.off) best = { word: known, off };
    }
  }
  return best.word;
}

const isTitleHit = ({ skill }: Hit) => skill === undefined;

function find(text: string): Hit[] {
  const typed = wordsIn(text);
  if (!typed.length) return [];
  const hits = hitsFor(typed);
  return hits.length ? hits : hitsFor(typed.map(respell));
}

const MOST_SHOWN = 30;

function named(title: string, { level }: ReturnType<typeof splitLevel>): string {
  if (!level?.name || wordsIn(title).includes(level.name.toLowerCase())) return title;
  return level.after ? `${title} ${level.name}` : `${level.name} ${title}`;
}

/** Job titles for what was typed so far, best first. Titles of the other kind show only when this kind has none. */
export function suggestRoles(text: string, kind: JobKind): RoleSuggestion[] {
  const split = splitLevel(text);
  const hits = find(split.rest);
  const own = hits.filter(({ entry }) => entry.kind === kind);
  const others = own.some(isTitleHit) ? [] : hits.filter((hit) => hit.entry.kind !== kind && isTitleHit(hit));
  const seen = new Set<string>();
  return [...own.filter(isTitleHit), ...others, ...own.filter((hit) => !isTitleHit(hit))].flatMap(({ entry, skill }) => {
    const title = named(entry.title, split);
    if (seen.has(title.toLowerCase())) return [];
    seen.add(title.toLowerCase());
    const note = skill ? `Uses ${getSkill(skill).name}` : entry.kind === kind ? entry.group : `${KIND_NAMES[entry.kind]}, ${entry.group}`;
    return [{ title, kind: entry.kind, description: describeRole(title, entry.role, split.level?.years), note, ready: true }];
  }).slice(0, MOST_SHOWN);
}

/** Any title the recruiter types, listed or not, with the closest description we have. */
export function roleFor(text: string, kind: JobKind): RoleSuggestion {
  const typed = text.trim().replace(/\s+/g, " ");
  const split = splitLevel(typed);
  const exact = byName.get(plain(typed));
  // "QA" is clearly testing work. "Manager" could be anything, so it gets no ready skills.
  const hits = find(split.rest).filter(isTitleHit);
  const alike = hits.filter(({ entry }) => entry.group === hits[0].entry.group).length;
  const guess = hits.length > 0 && alike / hits.length >= 2 / 3 ? hits[0].entry : undefined;
  const entry = exact ?? listed(typed) ?? listedInside(typed) ?? guess;
  const title = exact?.title ?? typed.charAt(0).toUpperCase() + typed.slice(1);
  return {
    title,
    kind: entry?.kind ?? kind,
    description: describeRole(title, entry?.role, split.level?.years),
    own: exact ? undefined : true,
    ready: entry !== undefined,
    note: entry ? `Starts from ${entry.title}` : "Add the skills you need yourself",
  };
}
