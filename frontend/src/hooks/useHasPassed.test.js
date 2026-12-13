import { act, renderHook } from "@testing-library/react";
import { useHasPassed } from "./useHasPassed";

describe("useHasPassed", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("flips to true exactly when the moment arrives (one re-render)", () => {
    let renders = 0;
    const closesAt = Date.now() + 5000;
    const { result } = renderHook(() => { renders += 1; return useHasPassed(closesAt); });
    const afterMount = renders;
    expect(result.current).toBe(false);

    act(() => jest.advanceTimersByTime(4999));
    expect(result.current).toBe(false);
    expect(renders).toBe(afterMount);          // no ticking while waiting

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(true);
    expect(renders).toBe(afterMount + 1);
  });

  test("already past -> true straight away", () => {
    const { result } = renderHook(() => useHasPassed(Date.now() - 1));
    expect(result.current).toBe(true);
  });
});
