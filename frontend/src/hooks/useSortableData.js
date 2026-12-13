import { useCallback, useMemo, useState } from "react";

/*
 * Sorts a list of rows by one key.
 *   const { sorted, sort, requestSort } = useSortableData(rows, { key: "votes", direction: "desc" });
 * requestSort("votes") on the current key flips the direction;
 * on a new key it starts with that key's `defaultDirection` (or "asc").
 * `getValue(row, key)` lets a table sort by something other than row[key].
 */
const defaultGetValue = (row, key) => row[key];

export function compareValues(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;                       // empty values always go last
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

export function useSortableData(rows, initialSort = null, getValue = defaultGetValue) {
  const [sort, setSort] = useState(initialSort);

  // useMemo: only re-sort when the rows or the sort settings actually change.
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const factor = sort.direction === "desc" ? -1 : 1;
    return [...rows].sort((x, y) => {
      const a = getValue(x, sort.key), b = getValue(y, sort.key);
      if (a == null || b == null) return compareValues(a, b);   // empty values last in BOTH directions
      return factor * compareValues(a, b);
    });
  }, [rows, sort, getValue]);

  // useCallback: a stable function, so memoised children that receive it don't re-render.
  const requestSort = useCallback((key, defaultDirection = "asc") => {
    setSort(current => (current && current.key === key
      ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
      : { key, direction: defaultDirection }));
  }, []);

  return { sorted, sort, requestSort };
}
