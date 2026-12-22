import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { measure, type Method } from "./measure";
import { allTexts, byMeaning, readVectors, today, together } from "./methods";

/** Chosen on the tuning jobs only, before the held out jobs were scored. */
const MEANING_SHARE = 0.7;

const file = (name: string) => new URL(`./${name}`, import.meta.url);

test("matching by meaning finds more of the right people than today's rules", () => {
  writeFileSync(file("texts.json"), `${JSON.stringify(allTexts(), null, 1)}\n`);
  const vectors = existsSync(file("vectors.json")) ? readVectors(JSON.parse(readFileSync(file("vectors.json"), "utf8"))) : {};
  const missing = allTexts().filter((text) => !vectors[text]);
  expect(missing, "Run the embed step in evaluation/README.md first").toEqual([]);

  const methods: [string, Method][] = [
    ["Today's rules", today],
    ["Meaning only", byMeaning(vectors)],
    [`Rules and meaning (${MEANING_SHARE * 100}% meaning)`, together(vectors, MEANING_SHARE)],
  ];
  const rows = (["tuning", "held out"] as const).flatMap((group) =>
    methods.map(([name, method]) => {
      const { found, foundOtherWords, right, fooled, jobs } = measure(method, group);
      return `| ${group} | ${name} | ${found} of ${right} | ${foundOtherWords} of ${right / 2} | ${fooled} of ${jobs} |`;
    }),
  );
  writeFileSync(
    file("RESULTS.md"),
    ["# Results", "", "Written by `npm run evaluate`.", "", "| Jobs | Method | Right people in the top 5 | Of those who used other words | Jobs where the lookalike beat a right person |", "| :-- | :-- | :-- | :-- | :-- |", ...rows, ""].join("\n"),
  );

  const before = measure(today, "held out");
  const after = measure(together(vectors, MEANING_SHARE), "held out");
  expect(after.found).toBeGreaterThan(before.found);
  expect(after.foundOtherWords).toBeGreaterThan(before.foundOtherWords);
});
