/**
 * How someone likes to work, as a point and three words. The point is drawn as a coloured light.
 * Recruiters see it, but it is never part of the score.
 */
export type Light = {
  /** 0 is calm, 1 is a rush. */
  x: number;
  /** 0 is a room full of people, 1 is working alone. */
  y: number;
};
export type Aura = { light?: Light; words: string[] };

export const WORDS = ["Warm", "Quick", "Steady", "Exact", "Funny", "Patient", "Bold", "Tidy", "Curious", "Kind", "Stubborn"];
export const WORD_COUNT = 3;
export const FIRST_LIGHT: Light = { x: 0.34, y: 0.26 };

type Colour = [number, number, number];
const CALM_CROWD: Colour = [255, 122, 92];
const BUSY_CROWD: Colour = [255, 64, 140];
const CALM_ALONE: Colour = [72, 190, 214];
// Kept light enough for dark text to stay readable on it.
const BUSY_ALONE: Colour = [152, 126, 255];
const GOLD: Colour = [255, 205, 90];
const TINTS: Colour[] = [[255, 196, 60], [90, 210, 190], [255, 110, 170]];

const mix = (from: Colour, to: Colour, share: number) => from.map((value, index) => value + (to[index] - value) * share) as Colour;
const css = (colour: Colour) => colour.map(Math.round).join(" ");

function ringOf({ x, y }: Light): Colour {
  const straight = mix(mix(CALM_CROWD, BUSY_CROWD, x), mix(CALM_ALONE, BUSY_ALONE, x), y);
  // Coral and blue cancel out to grey halfway down the calm side, so gold takes over there.
  const colour = mix(straight, GOLD, (1 - x) * (4 * y * (1 - y)) ** 6);
  const middle = (Math.max(...colour) + Math.min(...colour)) / 2;
  // Mixing two colours dulls them, so the result is made a little stronger again.
  return colour.map((value) => Math.max(60, Math.min(255, middle + (value - middle) * 1.35 + 14))) as Colour;
}

/** The colours of a light, ready for rgb(). Without a choice it is the candidate colour from the home page. */
export function coloursOf(light?: Light) {
  const ring = light ? ringOf(light) : CALM_CROWD;
  return {
    ring: css(ring),
    core: css(light ? mix(ring, GOLD, 0.55) : [255, 214, 110]),
    wash: css(mix(ring, [255, 255, 255], 0.72)),
    shade: css(mix(ring, [90, 120, 255], 0.5)),
    tints: TINTS.map((tint) => css(mix(ring, tint, 0.75))),
  };
}

export function describeLight({ x, y }: Light): string {
  const company = y < 0.4 ? "A full room" : y > 0.6 ? "Mostly on your own" : "A few good people";
  const pace = x < 0.4 ? "at a steady pace" : x > 0.6 ? "with plenty going on" : "some days busy, some not";
  return `${company}, ${pace}.`;
}

/** The same thing said to a recruiter about someone else. */
export function describeFor({ light, words }: Aura): string {
  const said = words.map((word) => word.toLowerCase());
  return [
    light && `Likes ${describeLight(light).replace("Mostly on your own", "working mostly alone").replace(/^A /, "a ")}`,
    said.length > 0 && `Called ${said.length > 1 ? `${said.slice(0, -1).join(", ")} and ${said.at(-1)}` : said[0]}.`,
  ].filter(Boolean).join(" ");
}

const within = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1;
const round = (value: number) => Math.round(value * 100) / 100;

export const placeLight = (x: number, y: number): Light => ({ x: round(Math.max(0.07, Math.min(0.93, x))), y: round(Math.max(0.06, Math.min(0.94, y))) });

/** Reads an aura that another person or an older version saved. Anything unexpected is left out. */
export function readAura(value: unknown): Aura {
  const { light, words } = (value !== null && typeof value === "object" ? value : {}) as { light?: Partial<Light> | null; words?: unknown };
  return {
    light: within(light?.x) && within(light?.y) ? { x: light.x, y: light.y } : undefined,
    words: Array.isArray(words) ? WORDS.filter((word) => words.includes(word)).slice(0, WORD_COUNT) : [],
  };
}

const KEY = "hireorbit-aura";

/** People choose their light before they sign in, and signing in leaves the page, so this device keeps it until then. */
export function savedAura(): Aura {
  try {
    return readAura(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return { words: [] };
  }
}

export function keepAura(aura: Aura | undefined) {
  try {
    if (aura) localStorage.setItem(KEY, JSON.stringify(aura));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. The light can also be chosen after signing in.
  }
}
