import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "./LoginPage";
import { renderWithProviders } from "../test/renderWithProviders";
import { ok, httpError, SAMPLE_USER } from "../test/fixtures";
import { authApi } from "../api/authApi";
import { TOKEN_KEY } from "../api/client";
import { storage } from "../utils/storage";

jest.mock("../api/authApi");

/* Integration test: the real form, hooks, validation, AuthContext, Redux and router together. */
describe("Login flow", () => {
  const renderLogin = () => renderWithProviders(<LoginPage />, { route: "/login", path: "/login" });

  test("empty submit shows validation errors and calls no API", async () => {
    renderLogin();
    await userEvent.setup().click(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByText("Enter your username.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  test("successful login saves the token, syncs clout and goes to the board", async () => {
    authApi.login.mockReturnValue(ok({ token: "abc123", user: SAMPLE_USER }));
    authApi.me.mockReturnValue(ok(SAMPLE_USER));       // AuthContext reloads the profile for the new token
    const user = userEvent.setup();
    const { store } = renderLogin();

    await user.type(screen.getByLabelText(/username/i), "  Meera ");
    await user.type(screen.getByLabelText(/^password/i), "Password@123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(authApi.login).toHaveBeenCalledWith("meera", "Password@123");   // trimmed + lower-cased
    expect(await screen.findByText("Welcome back, @meera")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/bets");
    expect(storage.load(TOKEN_KEY, null)).toBe("abc123");
    expect(store.getState().wallet.clout).toBe(1250);
  });

  test("wrong password shows the server's message and stays on the page", async () => {
    authApi.login.mockRejectedValue(httpError(401, "Wrong username or password."));
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText(/username/i), "meera");
    await user.type(screen.getByLabelText(/^password/i), "nope");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong username or password.");
    expect(screen.getByTestId("location")).toHaveTextContent("/login");
  });

  test("the demo account link fills in both fields", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: "fill in" }));
    expect(screen.getByLabelText(/username/i)).toHaveValue("meera");
    expect(screen.getByLabelText(/^password/i)).toHaveValue("Password@123");
  });

  test("the password can be shown and hidden", async () => {
    const user = userEvent.setup();
    renderLogin();
    const input = screen.getByLabelText(/^password/i);
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(input).toHaveAttribute("type", "text");
  });
});
