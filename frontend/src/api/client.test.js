import { errorMessage, isRetryable, withRetry } from "./client";
import { httpError } from "../test/fixtures";

describe("errorMessage", () => {
  test("prefers the message sent by the server (often from a SQL SIGNAL)", () => {
    expect(errorMessage(httpError(409, "You already voted on this bet."))).toBe("You already voted on this bet.");
  });
  test("custom messages per status code", () => {
    expect(errorMessage(httpError(404), { 404: "No such user." })).toBe("No such user.");
  });
  test("falls back to a readable sentence", () => {
    expect(errorMessage(httpError(503))).toBe("The server is having a moment. Try again.");
    expect(errorMessage(new Error("boom"))).toBe("Network error. Is the backend running?");
    expect(errorMessage(null)).toBe("Something went wrong.");
  });
});

describe("withRetry (exponential backoff)", () => {
  test("only network errors, 5xx and 429 are retryable", () => {
    expect(isRetryable(new Error("offline"))).toBe(true);
    expect(isRetryable(httpError(500))).toBe(true);
    expect(isRetryable(httpError(429))).toBe(true);
    expect(isRetryable(httpError(400))).toBe(false);
  });

  test("retries a failing request, then succeeds", async () => {
    const request = jest.fn()
      .mockRejectedValueOnce(httpError(503))
      .mockResolvedValueOnce({ data: "ok" });
    await expect(withRetry(request, 2, 1)).resolves.toEqual({ data: "ok" });
    expect(request).toHaveBeenCalledTimes(2);
  });

  test("does not retry a client error", async () => {
    const request = jest.fn().mockRejectedValue(httpError(400, "Bad input"));
    await expect(withRetry(request, 2, 1)).rejects.toThrow();
    expect(request).toHaveBeenCalledTimes(1);
  });
});
