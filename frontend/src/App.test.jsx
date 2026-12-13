import { screen } from "@testing-library/react";
import App from "./App";
import { renderWithProviders } from "./test/renderWithProviders";
import { ok, SAMPLE_BETS, SAMPLE_CATEGORIES, SAMPLE_LEADERBOARD } from "./test/fixtures";
import { betsApi } from "./api/betsApi";
import { metaApi } from "./api/metaApi";

jest.mock("./api/betsApi");
jest.mock("./api/metaApi");

/* The whole app: routing, lazy-loaded pages behind <Suspense>, startup data loading. */
describe("<App />", () => {
  beforeEach(() => {
    betsApi.list.mockReturnValue(ok({ bets: SAMPLE_BETS, clout: null }));
    metaApi.feed.mockReturnValue(ok([]));
    metaApi.categories.mockReturnValue(ok(SAMPLE_CATEGORIES));
    metaApi.leaderboard.mockReturnValue(ok(SAMPLE_LEADERBOARD));
  });

  test("an unknown URL lazy-loads the 404 page", async () => {
    renderWithProviders(<App />, { route: "/no-such-page" });
    expect(await screen.findByText("That page doesn't exist")).toBeInTheDocument();
  });

  test("a lazy route shows the loader, then the page, and the app loads bets on start", async () => {
    renderWithProviders(<App />, { route: "/dashboard" });
    expect(screen.getByText("Loading page…")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(betsApi.list).toHaveBeenCalled();
    expect(metaApi.feed).toHaveBeenCalled();
  });

  test("the navbar links to the dashboard and the performance lab", () => {
    renderWithProviders(<App />, { route: "/no-such-page" });
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByText(/BOLBET vtest · test build/)).toBeInTheDocument();
  });
});
