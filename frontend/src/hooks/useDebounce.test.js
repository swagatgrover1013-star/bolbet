import { act, renderHook } from "@testing-library/react";
import { useDebounce } from "./useDebounce";

describe("useDebounce", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("only updates after the value stops changing for `delay` ms", () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), { initialProps: { value: "w" } });
    expect(result.current).toBe("w");

    rerender({ value: "wi" });
    act(() => jest.advanceTimersByTime(200));
    rerender({ value: "wifi" });               // typed again before 300 ms: timer restarts
    act(() => jest.advanceTimersByTime(200));
    expect(result.current).toBe("w");

    act(() => jest.advanceTimersByTime(100));
    expect(result.current).toBe("wifi");
  });
});
