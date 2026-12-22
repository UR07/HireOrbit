import { CASES, isRightPerson, wordingOf, type Case, type Group } from "./cases";

/** Scores everyone for one job. A higher number means a better match. */
export type Method = (test: Case) => Map<string, number>;

export type Result = {
  /** Right people in the top 5, out of all the right people. */
  found: number;
  foundOtherWords: number;
  /** Right people placed in the first four places, out of four. */
  topFour: number;
  /** Jobs where the lookalike came above at least one right person. */
  fooled: number;
  jobs: number;
  right: number;
};

export function order(scores: Map<string, number>): string[] {
  // Ties go against the right people, so a method gets no credit for luck.
  const own = (id: string) => (wordingOf(id) === "lookalike" ? 0 : 1);
  return [...scores].sort((a, b) => b[1] - a[1] || own(a[0]) - own(b[0]) || a[0].localeCompare(b[0])).map(([id]) => id);
}

export function measure(method: Method, group?: Group, detail?: (test: Case, ranked: string[]) => void): Result {
  const result: Result = { found: 0, foundOtherWords: 0, topFour: 0, fooled: 0, jobs: 0, right: 0 };
  for (const test of CASES.filter((item) => !group || item.group === group)) {
    const ranked = order(method(test));
    detail?.(test, ranked);
    const right = (id: string) => isRightPerson(test.id, id);
    const topFive = ranked.slice(0, 5).filter(right);
    result.found += topFive.length;
    result.foundOtherWords += topFive.filter((id) => wordingOf(id) === "other words").length;
    result.topFour += ranked.slice(0, 4).filter(right).length;
    const lookalike = ranked.findIndex((id) => id.startsWith(`${test.id}:lookalike`));
    if (test.people.some(({ id }) => right(id) && (ranked.indexOf(id) < 0 || (lookalike >= 0 && ranked.indexOf(id) > lookalike)))) result.fooled += 1;
    result.jobs += 1;
    result.right += 4;
  }
  return result;
}
