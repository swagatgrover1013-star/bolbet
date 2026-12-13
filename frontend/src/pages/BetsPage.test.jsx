import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BetsPage from "./BetsPage";
import { renderWithProviders } from "../test/renderWithProviders";
import { makeBet, SAMPLE_BETS } from "../test/fixtures";

const stateWith = (items, extra = {}) => ({ bets: { items, status: "succeeded", fetching: false, error: null, ...extra } });
const questions = () => screen.queryAllByRole("article").map(card => card.querySelector(".question").textContent);

/* Integration: Redux data + URL search params + debounced search + filters + pagination. */
describe("Bets board", () => {
  test("shows every bet, the busiest first", () => {
    renderWithProviders(<BetsPage />, { route: "/bets", path: "/bets", preloadedState: stateWith(SAMPLE_BETS) });
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(questions()[0]).toMatch(/library wifi/);               // 300 votes
    expect(screen.getByText("Showing 1–4 of 4 bets")).toBeInTheDocument();
  });

  test("the category comes from the URL (#/bets?cat=Sports)", () => {
    renderWithProviders(<BetsPage />, { route: "/bets?cat=Sports", path: "/bets", preloadedState: stateWith(SAMPLE_BETS) });
    expect(questions()).toEqual(["Will our team win the inter-college final?"]);
  });

  test("search waits for typing to stop (debounce), then filters", async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderWithProviders(<BetsPage />, { route: "/bets", path: "/bets", preloadedState: stateWith(SAMPLE_BETS) });

    await user.type(screen.getByRole("searchbox"), "wifi");
    expect(screen.getByText("typing…")).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(4);       // not filtered yet

    act(() => jest.advanceTimersByTime(300));
    expect(questions()).toEqual(["Will the library wifi work during finals week?"]);
    jest.useRealTimers();
  });

  test("the Show filter hides closed bets", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BetsPage />, { route: "/bets", path: "/bets", preloadedState: stateWith(SAMPLE_BETS) });
    await user.click(screen.getByRole("button", { name: /show/i }));
    await user.click(screen.getByRole("menuitem", { name: "Open only" }));
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.queryByText("CLOSED")).not.toBeInTheDocument();
  });

  test("six bets per page, with pagination", async () => {
    const many = Array.from({ length: 8 }, (_, i) => makeBet({ id: i + 1, question: "Bet number " + (i + 1) + "?", votesA: 100 - i, votesB: 0 }));
    renderWithProviders(<BetsPage />, { route: "/bets", path: "/bets", preloadedState: stateWith(many) });
    expect(screen.getAllByRole("article")).toHaveLength(6);

    await userEvent.setup().click(within(screen.getByRole("navigation", { name: "Pagination" })).getByRole("button", { name: "2" }));
    expect(questions()).toEqual(["Bet number 7?", "Bet number 8?"]);
  });

  test("loading, error and empty states", () => {
    const { unmount } = renderWithProviders(<BetsPage />, { path: "/", preloadedState: stateWith([], { status: "loading" }) });
    expect(document.querySelectorAll(".skeleton")).toHaveLength(6);
    unmount();

    renderWithProviders(<BetsPage />, { path: "/", preloadedState: stateWith([], { status: "failed", error: "Server down" }) });
    expect(screen.getByRole("alert")).toHaveTextContent("Server down");
  });
});
