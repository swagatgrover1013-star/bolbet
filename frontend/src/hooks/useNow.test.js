import { act, renderHook } from "@testing-library/react";
import { clockListenerCount, useNow } from "./useNow";

describe("useNow (shared clock via useSyncExternalStore)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("ticks every second while used, and stops when nobody listens", () => {
    const a = renderHook(() => useNow());
    const b = renderHook(() => useNow());
    expect(clockListenerCount()).toBe(2);              // two components, ONE interval

    const start = a.result.current;
    act(() => jest.advanceTimersByTime(1000));
    expect(a.result.current).toBe(start + 1000);
    expect(b.result.current).toBe(a.result.current);   // everyone sees the same time

    a.unmount();
    b.unmount();
    expect(clockListenerCount()).toBe(0);
    expect(jest.getTimerCount()).toBe(0);              // the interval was cleared
  });
});
