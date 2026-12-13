import { byVotes, formatTimeLeft, shorten, stripHtml, timeAgo, totalVotes } from "./format";

describe("formatTimeLeft", () => {
  test.each([
    [0, "closing..."],
    [-5000, "closing..."],
    [45 * 1000, "45s left"],
    [5 * 60 * 1000, "5m left"],
    [(2 * 60 + 15) * 60 * 1000, "2h 15m left"],
    [(26 * 60) * 60 * 1000, "1d 2h left"]
  ])("%i ms -> %s", (ms, expected) => {
    expect(formatTimeLeft(ms)).toBe(expected);
  });
});

describe("timeAgo", () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date("2026-12-13T12:00:00Z")));
  afterEach(() => jest.useRealTimers());

  test("recent, minutes, hours and days", () => {
    const now = Date.now();
    expect(timeAgo(now - 20 * 1000)).toBe("just now");
    expect(timeAgo(now - 7 * 60 * 1000)).toBe("7m ago");
    expect(timeAgo(now - 3 * 3600 * 1000)).toBe("3h ago");
    expect(timeAgo(now - 50 * 3600 * 1000)).toBe("2d ago");
  });
});

describe("small helpers", () => {
  test("shorten only cuts long text", () => {
    expect(shorten("short", 10)).toBe("short");
    expect(shorten("a".repeat(12), 10)).toBe("aaaaaaaaaa...");
  });

  test("totalVotes and byVotes sort the busiest bet first", () => {
    const quiet = { votesA: 1, votesB: 2 };
    const busy = { votesA: 50, votesB: 50 };
    expect(totalVotes(busy)).toBe(100);
    expect([quiet, busy].sort(byVotes)).toEqual([busy, quiet]);
  });

  test("stripHtml removes tags and copes with null", () => {
    expect(stripHtml("<p>Hello <b>world</b></p>")).toBe("Hello world");
    expect(stripHtml(null)).toBe("");
  });
});
