import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BetCard from "./BetCard";
import { renderWithProviders } from "../../test/renderWithProviders";
import { makeBet, ok, SAMPLE_USER } from "../../test/fixtures";
import { betsApi } from "../../api/betsApi";
import { authApi } from "../../api/authApi";
import { metaApi } from "../../api/metaApi";
import { TOKEN_KEY } from "../../api/client";
import { storage } from "../../utils/storage";

jest.mock("../../api/betsApi");
jest.mock("../../api/authApi");
jest.mock("../../api/metaApi");

describe("<BetCard /> (UI + integration with Redux, router and auth)", () => {
  test("an open bet hides the percentages until you vote", () => {
    renderWithProviders(<BetCard bet={makeBet()} />);
    expect(screen.getByText(/mystery curry/)).toBeInTheDocument();
    expect(screen.getByText("by the house")).toBeInTheDocument();
    expect(screen.queryByText("60%")).not.toBeInTheDocument();
    expect(screen.getByText(/left$/)).toBeInTheDocument();             // live countdown
  });

  test("a guest who tries to vote is sent to the login page", async () => {
    renderWithProviders(<BetCard bet={makeBet()} />, { route: "/bets" });
    await userEvent.setup().click(screen.getByRole("button", { name: /legend now/ }));
    expect(screen.getByTestId("location")).toHaveTextContent("/login");
    expect(screen.getByText("Log in to vote")).toBeInTheDocument();
    expect(betsApi.vote).not.toHaveBeenCalled();
  });

  test("after voting, the split is shown and both options are disabled", () => {
    renderWithProviders(<BetCard bet={makeBet({ myVote: "A" })} />);
    expect(screen.getByText("60%")).toBeInTheDocument();
    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /legend now/ })).toBeDisabled();
    expect(screen.getByText(/You picked/)).toBeInTheDocument();
  });

  test("a closed bet shows CLOSED and the result", () => {
    renderWithProviders(<BetCard bet={makeBet({ closed: true, winner: "B", myVote: "B", payout: 25 })} />);
    expect(screen.getByText("CLOSED")).toBeInTheDocument();
    expect(screen.getByText("You won +25 clout")).toBeInTheDocument();
  });

  test("a logged-in user can vote: API called, store updated, toast shown", async () => {
    storage.save(TOKEN_KEY, "test-token");
    authApi.me.mockReturnValue(ok(SAMPLE_USER));
    metaApi.feed.mockReturnValue(ok([]));
    const bet = makeBet();
    betsApi.vote.mockReturnValue(ok({ bet: { ...bet, myVote: "B", votesB: 41 }, clout: 1260 }));

    const { store } = renderWithProviders(<BetCard bet={bet} />);
    await waitFor(() => expect(authApi.me).toHaveBeenCalled());
    await waitFor(() => expect(store.getState().wallet.clout).toBe(1250));   // profile loaded

    await userEvent.setup().click(screen.getByRole("button", { name: /complain/ }));
    expect(betsApi.vote).toHaveBeenCalledWith(1, "B");
    expect(await screen.findByText("Vote placed, +10 clout")).toBeInTheDocument();
    expect(store.getState().wallet.clout).toBe(1260);
  });
});
