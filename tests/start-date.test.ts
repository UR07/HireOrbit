import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkStart, daysUntil, draftOf, inTime, isoAfter, keepHireBy, keepStart, monthsOn, nextDates, placeOf, readDays, readIso, readStart, savedHireBy, savedStart, sayDay, sayEarly, sayFull, sayGap, sayHowMany, sayStart, soonest, SPAN, spanFor, startFrom } from "@/lib/start-date";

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
    expect([45, 46, undefined].map((noticeDays) => inTime({ noticeDays }, 45))).toEqual([true, false, undefined]);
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
  ])("sums up %j", (notices, said) => expect(sayHowMany(notices.map((noticeDays) => ({ noticeDays })), 45, "15 February")).toBe(said));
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

describe("a real date", () => {
  it("is only a day that is on the calendar", () => {
    expect(readIso("2028-02-29")?.getDate()).toBe(29);
    for (const wrong of ["2027-02-29", "2027-13-01", "2027-00-10", "2-3-2027", "02/03/2027", "", undefined, null, 20270302, {}]) expect(readIso(wrong)).toBeUndefined();
  });

  it("counts whole days both ways, on every day of the year", () => {
    for (let days = -366; days <= 366; days++) expect(daysUntil(today, isoAfter(today, days))).toBe(days);
    // The time of day does not matter.
    expect(daysUntil(new Date(2027, 0, 1, 23, 59), "2027-01-02")).toBe(1);
    expect(daysUntil(today, undefined)).toBeUndefined();
  });

  it("is written in full for a job post", () => expect(sayFull("2027-03-02")).toBe("2 March 2027"));
});

describe("a last working day", () => {
  const start = { lastDay: "2027-02-14", noticeDays: 45 };

  it("means they can start on the day after it, and that day does not move", () => {
    expect(sayDay(today, startFrom({ said: "2027-02-14" }, today).noticeDays!)).toBe("15 February");
    for (const on of [today, new Date(2027, 0, 20), new Date(2027, 1, 14)]) expect(sayDay(on, readStart(start, on).noticeDays!)).toBe("15 February");
  });

  it("is over once it has passed", () => {
    expect(readStart(start, new Date(2027, 1, 15)).noticeDays).toBe(0);
    expect(readStart(start, new Date(2029, 0, 1)).noticeDays).toBe(0);
    expect(draftOf(readStart(start, new Date(2027, 1, 20)))).toEqual({ said: "0", sooner: undefined });
  });

  it("falls back to the days of notice when the date is broken", () => {
    for (const lastDay of ["2027-02-31", "soon", 5, null, "2099-01-01", ["2027-02-14"]]) expect(readStart({ lastDay, noticeDays: 45 }, today)).toEqual({ noticeDays: 45, sooner: undefined });
  });
});

describe("a notice that can get shorter", () => {
  const bought = { noticeDays: 60, sooner: { how: "buyout" as const, cut: 45 } };

  it("makes someone a maybe, never a yes", () => {
    expect(soonest(bought)).toBe(15);
    expect([14, 15, 59, 60].map((needed) => inTime(bought, needed))).toEqual([false, "maybe", "maybe", true]);
    expect(sayEarly(today, bought)).toBe("16 January, if the notice is bought out");
    expect(sayEarly(today, { noticeDays: 20, sooner: { how: "agreed", cut: 20 } })).toBe("now, if the employer agrees");
    expect(sayEarly(today, { noticeDays: 60 })).toBeUndefined();
  });

  it.each([
    [[0, bought, bought], "1 of the 3 closest people can start by 15 February. 2 more could with a shorter notice."],
    [[90, bought], "None of the 2 closest people can start by 15 February. 1 could with a shorter notice."],
    [[bought], "The closest person cannot start by 15 February. They could with a shorter notice."],
    [[0, bought, undefined], "1 of the 3 closest people can start by 15 February. 1 more could with a shorter notice. 1 has not said."],
  ])("is counted apart in %j", (people, said) => expect(sayHowMany(people.map((one) => (typeof one === "object" ? one : { noticeDays: one })), 45, "15 February")).toBe(said));

  it("moves with a fixed last day", () => {
    const start = startFrom({ said: "2027-02-14", sooner: { how: "agreed", days: "20" } }, today);
    expect(start).toEqual({ noticeDays: 45, lastDay: "2027-02-14", sooner: { how: "agreed", cut: 25 } });
    // Five days later the same day is five days closer.
    expect(soonest(readStart(start, new Date(2027, 0, 6)))).toBe(15);
    expect(soonest(readStart(start, new Date(2027, 1, 10)))).toBe(0);
  });

  it("is dropped when what was stored makes no sense", () => {
    for (const sooner of [{ how: "bribe", cut: 5 }, { how: "buyout", cut: -5 }, { how: "buyout", cut: 0 }, { how: "buyout", cut: 1.5 }, { how: "buyout", cut: "9" }, { how: "agreed", cut: 9999 }, "yes", null, []]) {
      expect(readStart({ noticeDays: 60, sooner }, today).sooner).toBeUndefined();
    }
  });
});

describe("what someone types", () => {
  it.each([
    [{ said: "" }, {}],
    [{ said: "45" }, {}],
    [{ said: "400" }, { said: "Enter whole days, from 0 to 365." }],
    [{ said: "2026-12-31" }, {}],
    [{ said: "2028-01-01" }, { said: "Pick a day less than a year from today." }],
    [{ said: "0002-02-14" }, { said: "Pick a day less than a year from today." }],
    [{ said: "60", sooner: { how: "buyout" as const, days: "15" } }, {}],
    [{ said: "60", sooner: { how: "buyout" as const, days: "" } }, { sooner: "Enter fewer than 60 days." }],
    [{ said: "60", sooner: { how: "buyout" as const, days: "60" } }, { sooner: "Enter fewer than 60 days." }],
    // With no notice to shorten, the old answer does not get in the way.
    [{ said: "0", sooner: { how: "buyout" as const, days: "" } }, {}],
  ])("checks %j", (draft, problems) => expect(checkStart(draft, today)).toEqual(problems));

  it("is the same after it was stored and read back", () => {
    for (const draft of [{ said: "45" }, { said: "2027-02-14" }, { said: "60", sooner: { how: "buyout" as const, days: "15" } }, { said: "2027-02-14", sooner: { how: "agreed" as const, days: "0" } }]) {
      expect(draftOf(readStart(JSON.parse(JSON.stringify(startFrom(draft, today))), today))).toEqual({ sooner: undefined, ...draft });
    }
    expect(startFrom({ said: "2099-01-01" }, today)).toEqual({});
  });
});

describe("what this device keeps", () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.useFakeTimers({ now: today });
    vi.stubGlobal("localStorage", { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("holds the start date until signing in", () => {
    const start = { noticeDays: 45, lastDay: "2027-02-14", sooner: { how: "buyout" as const, cut: 30 } };
    keepStart(start);
    expect(savedStart()).toEqual(start);
    keepStart(undefined);
    expect(savedStart()).toBeUndefined();
    kept.set("hireorbit-notice", "{broken");
    expect(savedStart()).toBeUndefined();
  });

  it("holds a hire by date for each open job, and forgets one that has passed", () => {
    keepHireBy(["a", "b"], "a", "2027-01-20");
    keepHireBy(["a", "b"], "b", "2027-03-01");
    expect([savedHireBy("a"), savedHireBy("b"), savedHireBy("c")]).toEqual(["2027-01-20", "2027-03-01", undefined]);
    keepHireBy(["b"], "b", "2027-03-02");
    expect([savedHireBy("a"), savedHireBy("b")]).toEqual([undefined, "2027-03-02"]);
    vi.setSystemTime(new Date(2027, 2, 3));
    expect(savedHireBy("b")).toBeUndefined();
    kept.set("hireorbit-hire-by", "null");
    expect(savedHireBy("b")).toBeUndefined();
  });

  it("does not break when storage is blocked", () => {
    vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } });
    keepStart({ noticeDays: 1 });
    keepHireBy(["a"], "a", "2027-01-20");
    expect([savedStart(), savedHireBy("a")]).toEqual([undefined, undefined]);
  });
});
