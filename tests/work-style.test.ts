import { describe, expect, it } from "vitest";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { buildProfile, detailsFrom, fromStored, toStored } from "@/lib/accounts/candidate-profile";
import { describeFor, describePlace, placeAt, readWorkStyle, type WorkStyle } from "@/lib/work-style";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";

const aura: WorkStyle = { light: { x: 0.34, y: 0.26 }, words: ["Warm", "Steady", "Funny"] };

describe("how a candidate likes to work", () => {
  it.each([
    [0.1, 0.1, "A full room, at a steady pace."],
    [0.9, 0.1, "A full room, with plenty going on."],
    [0.5, 0.5, "A few good people, some days busy, some not."],
    [0.1, 0.9, "Mostly on your own, at a steady pace."],
  ])("says what the place %s, %s means", (x, y, meaning) => expect(describePlace({ x, y })).toBe(meaning));

  it("tells a recruiter about the place and the words", () => {
    expect(describeFor(aura)).toBe("Likes a full room, at a steady pace. Called warm, steady and funny.");
    expect(describeFor({ light: { x: 0.9, y: 0.9 }, words: [] })).toBe("Likes working mostly alone, with plenty going on.");
    expect(describeFor({ words: ["Kind"] })).toBe("Called kind.");
    expect(describeFor({ words: [] })).toBe("");
  });

  it("keeps the place inside its field", () => {
    expect(placeAt(-3, 7)).toEqual({ x: 0.07, y: 0.94 });
    expect(placeAt(0.3333, 0.5)).toEqual({ x: 0.33, y: 0.5 });
  });

  it("is saved with the profile", () => {
    const profile = buildProfile(SAMPLE_CANDIDATES[0], { ...detailsFrom(SAMPLE_CANDIDATES[0]), aura });
    const stored: unknown = JSON.parse(JSON.stringify(toStored(profile)));
    expect(fromStored({ id: "1", name: "Someone", profile: stored }).aura).toEqual(aura);
  });

  it.each([
    [undefined],
    ["purple"],
    [{ light: { x: 4, y: 0.2 }, words: "Warm" }],
    [{ light: { x: "0.2", y: 0.2 }, words: ["<b>Warm</b>", "Call me on 90000 00000", 7] }],
  ])("leaves out anything unexpected in a saved profile: %j", (saved) => expect(readWorkStyle(saved)).toEqual({ light: undefined, words: [] }));

  it("never holds more than three words", () => {
    expect(readWorkStyle({ words: ["Kind", "Bold", "Warm", "Tidy", "Quick"] }).words).toHaveLength(3);
  });

  it("never changes a score", () => {
    const scores = (change: Partial<WorkStyle> | undefined) =>
      SAMPLE_JOBS.map(({ text }) => {
        const { experienced, fresher } = rankCandidates(parseJob(text), SAMPLE_CANDIDATES.map((candidate) => ({ ...candidate, aura: change && { ...aura, ...change } })));
        return [...experienced, ...fresher].map(({ candidate, score }) => [candidate.id, score]);
      });
    expect(scores({})).toEqual(scores(undefined));
    expect(scores({ light: { x: 0.93, y: 0.94 }, words: ["Stubborn"] })).toEqual(scores(undefined));
  });
});
