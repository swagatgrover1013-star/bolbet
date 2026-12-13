import { lazyWithPreload } from "./lazyWithPreload";

describe("lazyWithPreload", () => {
  test("preload downloads once and is remembered", async () => {
    const factory = jest.fn(() => Promise.resolve({ default: () => null }));
    const Page = lazyWithPreload(factory);
    expect(Page.isLoaded()).toBe(false);

    await Page.preload();
    await Page.preload();
    expect(factory).toHaveBeenCalledTimes(1);
    expect(Page.isLoaded()).toBe(true);
  });

  test("a failed download is not cached, so it can be retried", async () => {
    const factory = jest.fn()
      .mockRejectedValueOnce(new Error("Failed to fetch dynamically imported module"))
      .mockResolvedValueOnce({ default: () => null });
    const Page = lazyWithPreload(factory);

    await expect(Page.preload()).rejects.toThrow();
    expect(Page.isLoaded()).toBe(false);
    await Page.preload();
    expect(factory).toHaveBeenCalledTimes(2);
    expect(Page.isLoaded()).toBe(true);
  });
});
