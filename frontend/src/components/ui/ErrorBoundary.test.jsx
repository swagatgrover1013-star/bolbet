import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorBoundary, { isChunkLoadError } from "./ErrorBoundary";

function Bomb({ error }) {
  throw error;
}

// Crashes while `broken` is true (React retries a failed render once by itself,
// so the failure has to last until the test fixes it).
let broken = true;
function Flaky() {
  if (broken) throw new Error("First render failed");
  return <p>Recovered</p>;
}

describe("<ErrorBoundary />", () => {
  let spy;
  beforeEach(() => { spy = jest.spyOn(console, "error").mockImplementation(() => {}); });
  afterEach(() => spy.mockRestore());

  test("shows the error instead of a blank page, and can retry", async () => {
    broken = true;
    render(<ErrorBoundary><Flaky /></ErrorBoundary>);
    expect(screen.getByRole("alert")).toHaveTextContent("First render failed");

    broken = false;                                  // "the problem went away"

    await userEvent.setup().click(screen.getByRole("button", { name: /try again/i }));
    expect(screen.getByText("Recovered")).toBeInTheDocument();
  });

  test("a failed lazy chunk asks for a reload", () => {
    render(<ErrorBoundary><Bomb error={new TypeError("Failed to fetch dynamically imported module: /assets/BetsPage-x.js")} /></ErrorBoundary>);
    expect(screen.getByText("Couldn't load this page")).toBeInTheDocument();
    expect(screen.getByText(/newer version/i)).toBeInTheDocument();
  });

  test("isChunkLoadError recognises the browsers' messages", () => {
    expect(isChunkLoadError(new Error("Importing a module script failed."))).toBe(true);
    expect(isChunkLoadError({ name: "ChunkLoadError" })).toBe(true);
    expect(isChunkLoadError(new Error("x is undefined"))).toBe(false);
  });
});
