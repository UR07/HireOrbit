/**
 * How someone likes to work, as a place on a field and three words.
 * Recruiters see it, but it is never part of the score.
 */
export type Place = {
  /** 0 is calm, 1 is a rush. */
  x: number;
  /** 0 is a room full of people, 1 is working alone. */
  y: number;
};
/** The place is saved as "light", the name it had when the first people chose one. */
export type WorkStyle = { light?: Place; words: string[] };

export const WORDS = ["Warm", "Quick", "Steady", "Exact", "Funny", "Patient", "Bold", "Tidy", "Curious", "Kind", "Stubborn"];
export const WORD_COUNT = 3;
export const FIRST_PLACE: Place = { x: 0.34, y: 0.26 };

export function describePlace({ x, y }: Place): string {
  const company = y < 0.4 ? "A full room" : y > 0.6 ? "Mostly on your own" : "A few good people";
  const pace = x < 0.4 ? "at a steady pace" : x > 0.6 ? "with plenty going on" : "some days busy, some not";
  return `${company}, ${pace}.`;
}

/** The same thing said to a recruiter about someone else. */
export function describeFor({ light, words }: WorkStyle): string {
  const said = words.map((word) => word.toLowerCase());
  return [
    light && `Likes ${describePlace(light).replace("Mostly on your own", "working mostly alone").replace(/^A /, "a ")}`,
    said.length > 0 && `Called ${said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : said[0]}.`,
  ].filter(Boolean).join(" ");
}

const within = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;
const round = (value: number) => Math.round(value * 100) / 100;

export const placeAt = (x: number, y: number): Place => ({ x: round(Math.max(0.07, Math.min(0.93, x))), y: round(Math.max(0.06, Math.min(0.94, y))) });

/** Reads what another person or an older version saved. Anything unexpected is left out. */
export function readWorkStyle(value: unknown): WorkStyle {
  const { light, words } = (value !== null && typeof value === "object" ? value : {}) as { light?: Partial<Place> | null; words?: unknown };
  return {
    light: within(light?.x) && within(light?.y) ? { x: light.x, y: light.y } : undefined,
    words: Array.isArray(words) ? WORDS.filter((word) => words.includes(word)).slice(0, WORD_COUNT) : [],
  };
}
