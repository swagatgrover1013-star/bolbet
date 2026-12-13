import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RenderLabPage from "./RenderLabPage";
import { renderWithProviders } from "../test/renderWithProviders";
import { profilerStore } from "../components/perf/profilerStore";

describe("Performance lab page", () => {
  afterEach(() => act(() => profilerStore.clear()));

  test("the React Profiler records commits of the demo", async () => {
    renderWithProviders(<RenderLabPage />);
    expect(screen.getByRole("cell", { name: "mount" })).toBeInTheDocument();     // the first render

    await userEvent.setup().type(screen.getByLabelText(/re-render the parent/i), "a");
    expect(screen.getAllByRole("cell", { name: "update" }).length).toBeGreaterThan(0);

    await userEvent.setup().click(screen.getAllByRole("button", { name: "Clear" })[0]);
    expect(screen.getByText("Type in the box above to record renders.")).toBeInTheDocument();
  });

  test("lists every route and how it is loaded", () => {
    renderWithProviders(<RenderLabPage />);
    expect(screen.getByText("#/dashboard")).toBeInTheDocument();
    expect(screen.getByText("In the main bundle")).toBeInTheDocument();          // the home page
    expect(screen.getAllByText("React.lazy (own chunk)").length).toBeGreaterThan(5);
  });

  test("profilerStore keeps only the last 8 commits, newest first", () => {
    for (let i = 0; i < 10; i++) profilerStore.record("x", "update", i, i);
    const entries = profilerStore.get();
    expect(entries).toHaveLength(8);
    expect(entries[0].n).toBe(10);
  });
});
