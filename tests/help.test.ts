import { describe, expect, it } from "vitest";
import { findHelp, HELP, replyTo } from "@/lib/help";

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
    ["can the notice be bought out", "What if my notice can be bought out?"],
    ["is buyout possible", "What if my notice can be bought out?"],
    ["last working day", "Why do you ask when I could start?"],
    ["what is needed by", "What does the hire by date do?"],
    ["can freshers apply", "I am a fresher. Can I join?"],
  ])("answers: %s", (asked, question) => expect(findHelp(asked).map((help) => help.question)).toContain(question));

  it("finds every question by its own words", () => {
    for (const { question } of HELP.flatMap(({ items }) => items)) expect(findHelp(question)[0].question).toBe(question);
  });

  it("says nothing when it does not know", () => {
    expect(findHelp("what is the weather")).toEqual([]);
    expect(findHelp("???")).toEqual([]);
  });

  it.each([
    ["i didnt understand", /not clear/],
    ["I didn't understand", /not clear/],
    ["I don't get it", /not clear/],
    ["it still does not work", /not solved yet/],
    ["that did not help", /not solved yet/],
    ["can I talk to someone", /^Of course/],
    ["what is the weather", /^Thank you for your question/],
  ])("gives a next step for: %s", (asked, text) => {
    const reply = replyTo(asked);
    expect(reply.text).toMatch(text);
    expect(reply.showContact).toBe(true);
  });

  it("greets people, and answers a question that begins with a greeting", () => {
    expect(replyTo("hello").showTopics).toBe(true);
    expect(replyTo("thank you").text).toMatch(/welcome/);
    expect(replyTo("hi, I cannot sign in").answers).toHaveLength(1);
  });
});
