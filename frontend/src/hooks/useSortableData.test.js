import { act, renderHook } from "@testing-library/react";
import { compareValues, useSortableData } from "./useSortableData";

const rows = [
  { id: 1, name: "bet 10", votes: 5 },
  { id: 2, name: "bet 2", votes: 50 },
  { id: 3, name: "Bet 1", votes: null }
];

describe("compareValues", () => {
  test("numbers numerically, text naturally and case-insensitively, empty last", () => {
    expect(compareValues(2, 10)).toBeLessThan(0);
    expect(compareValues("bet 2", "bet 10")).toBeLessThan(0);
    expect(compareValues("Bet", "bet")).toBe(0);
    expect(compareValues(null, 1)).toBeGreaterThan(0);
  });
});

describe("useSortableData", () => {
  test("unsorted until asked, then toggles direction on the same key", () => {
    const { result } = renderHook(() => useSortableData(rows));
    expect(result.current.sorted).toBe(rows);

    act(() => result.current.requestSort("name"));
    expect(result.current.sorted.map(r => r.id)).toEqual([3, 2, 1]);

    act(() => result.current.requestSort("name"));
    expect(result.current.sort).toEqual({ key: "name", direction: "desc" });
    expect(result.current.sorted.map(r => r.id)).toEqual([1, 2, 3]);
  });

  test("a new key starts with its default direction; empty values stay last", () => {
    const { result } = renderHook(() => useSortableData(rows, { key: "name", direction: "asc" }));
    act(() => result.current.requestSort("votes", "desc"));
    expect(result.current.sorted.map(r => r.votes)).toEqual([50, 5, null]);
  });

  test("custom getValue and stable output while inputs don't change", () => {
    const getValue = (row, key) => (key === "len" ? row.name.length : row[key]);
    const { result, rerender } = renderHook(() => useSortableData(rows, { key: "len", direction: "asc" }, getValue));
    const first = result.current.sorted;
    expect(first.map(r => r.id)).toEqual([2, 3, 1]);
    rerender();
    expect(result.current.sorted).toBe(first);   // useMemo: no re-sort on an unrelated render
    expect(rows.map(r => r.id)).toEqual([1, 2, 3]); // the original array is never mutated
  });
});
