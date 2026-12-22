import { describe, expect, it } from "vitest";
import { findHelp, HELP } from "@/lib/help";

describe("the help chat", () => {
  it.each([
    ["recruiter is asking 5000 rupees for the job", "A recruiter asked me for money. What should I do?"],
    ["mujhse paise maang rahe hai", "A recruiter asked me for money. What should I do?"],
    ["is this company fake", "A recruiter asked me for money. What should I do?"],
    ["I didn't receive the code", "I cannot sign in. What should I do?"],
    ["login problem", "I cannot sign in. What should I do?"],
    ["how to delete my account", "Can I hide or delete my profile?"],
    ["is it available in Mumbai?", "Which cities does it cover?"],
    ["how can I upload my cv", "How do I make my profile?"],
    ["I want to hire a developer", "How do I post a job?"],
    ["what is my match score", "How is the score worked out?"],
    ["what are the fees for recruiters", "What does it cost recruiters?"],
    ["who sees my mobile number", "Who can see my phone number and email?"],
    ["can freshers apply", "I am a fresher. Can I join?"],
  ])("answers: %s", (asked, question) => expect(findHelp(asked).map((help) => help.question)).toContain(question));

  it("finds every question by its own words", () => {
    for (const { question } of HELP.flatMap(({ items }) => items)) expect(findHelp(question)[0].question).toBe(question);
  });

  it("says nothing when it does not know", () => {
    expect(findHelp("what is the weather")).toEqual([]);
    expect(findHelp("???")).toEqual([]);
  });
});
