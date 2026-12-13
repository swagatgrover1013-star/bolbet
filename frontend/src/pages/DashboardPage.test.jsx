import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DashboardPage from "./DashboardPage";
import { renderWithProviders } from "../test/renderWithProviders";
import { ok, httpError, SAMPLE_BETS, SAMPLE_CATEGORIES, SAMPLE_LEADERBOARD } from "../test/fixtures";
import { metaApi } from "../api/metaApi";
import { betsApi } from "../api/betsApi";

jest.mock("../api/metaApi");
jest.mock("../api/betsApi");

const loadedState = { bets: { items: SAMPLE_BETS, status: "succeeded", fetching: false, error: null } };

function renderDashboard() {
  return renderWithProviders(<DashboardPage />, { route: "/dashboard", preloadedState: loadedState });
}

/* Mini project: the dashboard component set working together on real-shaped data. */
describe("Dashboard page", () => {
  beforeEach(() => {
    metaApi.categories.mockReturnValue(ok(SAMPLE_CATEGORIES));
    metaApi.leaderboard.mockReturnValue(ok(SAMPLE_LEADERBOARD));
  });

  test("stat cards are computed from the bets in the store", async () => {
    renderDashboard();
    expect(screen.getByText("Total bets").closest(".stat-card")).toHaveTextContent("43 open · 1 closed");
    expect(screen.getByText("Votes cast").closest(".stat-card")).toHaveTextContent("500about 125 per bet");
    expect(screen.getByText("Closest call").closest(".stat-card")).toHaveTextContent("51% / 49%");
    expect(await screen.findByText("Academics", { selector: ".stat-value" })).toBeInTheDocument();
  });

  test("charts show the API data (category view + leaderboard procedure)", async () => {
    renderDashboard();
    expect(await screen.findByLabelText("Academics: 797")).toBeInTheDocument();
    expect(await screen.findByLabelText("@simran: 2,165")).toBeInTheDocument();
    expect(metaApi.leaderboard).toHaveBeenCalledWith("weekly");
  });

  test("switching the period reloads the leaderboard", async () => {
    renderDashboard();
    await screen.findByLabelText("@simran: 2,165");
    await userEvent.setup().click(screen.getByRole("tab", { name: "All time" }));
    await waitFor(() => expect(metaApi.leaderboard).toHaveBeenLastCalledWith("alltime"));
    expect(screen.getByText(/Top 10 by clout · all time/)).toBeInTheDocument();
  });

  test("the bets table is sorted by votes and can be filtered by category", async () => {
    renderDashboard();
    const table = screen.getByRole("table", { name: /all bets/i });
    const firstCells = () => within(table).getAllByRole("row").slice(1).map(r => within(r).getAllByRole("cell")[0].textContent);
    expect(firstCells()[0]).toMatch(/library wifi/);            // 300 votes, the most

    await userEvent.setup().click(screen.getByRole("tab", { name: /^Sports/ }));
    expect(firstCells()).toEqual(["Will our team win the inter-college final?"]);
  });

  test("a failed request shows an error with a working retry", async () => {
    metaApi.categories.mockRejectedValueOnce(httpError(503, "Database is waking up."));
    renderDashboard();
    expect(await screen.findByText("Couldn't load categories")).toBeInTheDocument();
    expect(screen.getByText("Database is waking up.")).toBeInTheDocument();

    await userEvent.setup().click(screen.getAllByRole("button", { name: /try again/i })[0]);
    expect(await screen.findByLabelText("Academics: 797")).toBeInTheDocument();
  });

  test("Refresh reloads bets, categories and leaderboard", async () => {
    betsApi.list.mockReturnValue(ok({ bets: SAMPLE_BETS, clout: null }));
    renderDashboard();
    await screen.findByLabelText("Academics: 797");
    await userEvent.setup().click(screen.getByRole("button", { name: /refresh/i }));
    await waitFor(() => expect(betsApi.list).toHaveBeenCalledTimes(1));
    expect(metaApi.categories).toHaveBeenCalledTimes(2);
    expect(metaApi.leaderboard).toHaveBeenCalledTimes(2);
  });
});
