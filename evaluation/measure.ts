import { CASES, isRightPerson, wordingOf, type Case, type Group } from "./cases";

/** Scores everyone for one job. A higher number means a better match. */
export type Method = (test: Case) => Map<string, number>;

export type Result = {
  jobs: number;
  right: number;
  /** Right people in the top 5. */
  found: number;
  foundOtherWords: number;
  /** Jobs where the lookalike came above at least one right person. */
  fooled: number;
};

function order(scores: Map<string, number>): string[] {
  // Ties go against the right people, so a method gets no credit for luck.
  const own = (id: string) => (wordingOf(id) === "lookalike" ? 0 : 1);
  return [...scores].sort((a, b) => b[1] - a[1] || own(a[0]) - own(b[0]) || a[0].localeCompare(b[0])).map(([id]) => id);
}

export function measure(method: Method, group: Group): Result {
  const result: Result = { jobs: 0, right: 0, found: 0, foundOtherWords: 0, fooled: 0 };
  for (const test of CASES.filter((item) => item.group === group)) {
    const ranked = order(method(test));
    const right = test.people.map(({ id }) => id).filter((id) => isRightPerson(test.id, id));
    const place = (id: string) => (ranked.includes(id) ? ranked.indexOf(id) : Infinity);
    const found = right.filter((id) => place(id) < 5);
    const lookalike = test.people.find(({ id }) => wordingOf(id) === "lookalike")!.id;

    result.jobs += 1;
    result.right += right.length;
    result.found += found.length;
    result.foundOtherWords += found.filter((id) => wordingOf(id) === "other words").length;
    if (right.some((id) => place(id) > place(lookalike))) result.fooled += 1;
  }
  return result;
}
