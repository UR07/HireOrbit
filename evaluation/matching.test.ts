import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { compareMeaning, jobLines, personLines } from "@/lib/matching/meaning";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates, toScorable } from "@/lib/matching/rank";
import { loadFromDisk } from "../tests/load-model";
import { CASES } from "./cases";
import { measure, type Method } from "./measure";

test("AI matching finds more of the right people than shared words", async () => {
  const everyone = CASES.flatMap(({ people }) => people);
  const usual = SAMPLE_CANDIDATES.map(toScorable);
  const read = await loadFromDisk();
  const vectors = new Map<string, Float32Array>();
  for (const line of [...CASES.flatMap(({ text }) => jobLines(text)), ...[...everyone, ...usual].flatMap(personLines)]) {
    if (!vectors.has(line)) vectors.set(line, await read(line));
  }

  const scores = (withAi: boolean): Method => (item) => {
    const ranked = rankCandidates(parseJob(item.text), everyone, withAi ? compareMeaning(item.text, usual, vectors) : undefined);
    return new Map(ranked[item.track].map(({ candidate, score }) => [candidate.id, score]));
  };
  const rows = (["first", "final"] as const).flatMap((group) =>
    ([["Shared words", false], ["AI", true]] as const).map(([name, withAi]) => ({ group, name, ...measure(scores(withAi), group) })),
  );
  writeFileSync(
    new URL("./RESULTS.md", import.meta.url),
    [
      "# Results", "", "Written by `npm run evaluate`.", "",
      "| Jobs | Matching | Right people in the top 5 | Of those who used other words | Jobs where the lookalike beat a right person |",
      "| :-- | :-- | :-- | :-- | :-- |",
      ...rows.map((row) => `| ${row.group} | ${row.name} | ${row.found} of ${row.right} | ${row.foundOtherWords} of ${row.right / 2} | ${row.fooled} of ${row.jobs} |`),
      "",
    ].join("\n"),
  );

  const [, , words, ai] = rows;
  expect(ai.found).toBeGreaterThan(words.found);
  expect(ai.foundOtherWords).toBeGreaterThan(words.foundOtherWords);
}, 120_000);
