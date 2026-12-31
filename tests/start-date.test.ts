import { describe, expect, it } from "vitest";
import { inTime, monthsOn, nextDates, placeOf, readDays, sayDay, sayGap, sayHowMany, sayStart, SPAN, spanFor } from "@/lib/start-date";

const today = new Date(2027, 0, 1);

describe("when someone could start", () => {
  it("counts the notice from today", () => {
    expect(sayStart(today, 0)).toBe("Now");
    expect(sayStart(today, 30)).toBe("31 January");
    expect(sayStart(today, 60)).toBe("2 March");
    // 2028 has a 29 February.
    expect(sayDay(new Date(2028, 1, 1), 28)).toBe("29 February");
    expect(sayDay(today, 365)).toBe("1 January 2028");
  });

  it("knows who is in time, and who has not said", () => {
    expect([inTime(45, 45), inTime(46, 45), inTime(undefined, 45)]).toEqual([true, false, undefined]);
    expect(sayGap(45, 45)).toBe("Exactly on your date");
    expect(sayGap(30, 45)).toBe("15 days before you need them");
    expect(sayGap(46, 45)).toBe("1 day after you need them");
  });

  it.each([
    [[0, 30, 60], "2 of the 3 closest people can start by 15 February."],
    [[0, 30], "All 2 closest people can start by 15 February."],
    [[60, 90], "None of the 2 closest people can start by 15 February."],
    [[0, undefined, undefined], "1 of the 3 closest people can start by 15 February. 2 have not said."],
    [[0], "The closest person can start by 15 February."],
    [[90], "The closest person cannot start by 15 February."],
    [[undefined], "The closest person has not said when they can start."],
  ])("sums up %j", (notices, said) => expect(sayHowMany(notices, 45, "15 February")).toBe(said));
});

describe("the timeline", () => {
  it("places days between its two ends", () => {
    expect([placeOf(0), placeOf(49), placeOf(98), placeOf(400), placeOf(-3)]).toEqual([0, 0.5, 1, 1, 0]);
  });

  it("stretches for a job that can wait longer, but not for ever", () => {
    expect([spanFor(30), spanFor(120), spanFor(1000)]).toEqual([SPAN, 120, 180]);
  });

  it("marks the months, and skips one that would touch the edge", () => {
    expect(monthsOn(today).map(({ name }) => name)).toEqual(["Feb", "Mar", "Apr"]);
    // 1 February is only two days away here.
    expect(monthsOn(new Date(2027, 0, 30)).map(({ name }) => name)).toEqual(["Mar", "Apr", "May"]);
  });

  it("offers three dates that fit on it, on every day of the year", () => {
    for (let day = 0; day < 366; day++) {
      const dates = nextDates(new Date(2027, 0, 1 + day));
      expect(dates[0]).toBeGreaterThanOrEqual(7);
      expect(dates[0]).toBeLessThan(dates[1]);
      expect(dates[2]).toBeLessThanOrEqual(SPAN);
    }
    expect(nextDates(today)).toEqual([14, 45, 73]);
  });
});

it.each([["30", 30], ["0", 0], [" 45 ", 45], ["", undefined], ["-5", undefined], ["1.5", undefined], ["400", undefined], ["soon", undefined]])("reads %j as days", (typed, days) => expect(readDays(typed)).toBe(days));
