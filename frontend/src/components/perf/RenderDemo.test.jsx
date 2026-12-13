import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RenderDemo from "./RenderDemo";

/* These tests prove the re-render rules the Performance lab teaches. */
const count = title => Number(screen.getByTestId("count-" + title).textContent);

describe("<RenderDemo /> re-render behaviour", () => {
  test("typing re-renders the plain child every time, the memo children never", async () => {
    const user = userEvent.setup();
    render(<RenderDemo />);
    expect(count("Plain child")).toBe(1);
    expect(count("memo child")).toBe(1);

    await user.type(screen.getByLabelText(/re-render the parent/i), "abc");   // 3 parent renders

    expect(count("Plain child")).toBe(4);
    expect(count("memo child")).toBe(1);
    expect(count("memo + function prop")).toBe(1);      // useCallback keeps the prop identical
    expect(count("memo + object prop")).toBe(1);        // useMemo keeps the prop identical
  });

  test("without useCallback/useMemo, memo stops helping", async () => {
    const user = userEvent.setup();
    render(<RenderDemo />);
    await user.click(screen.getByRole("checkbox"));      // switch to fresh values each render
    const fnBefore = count("memo + function prop");
    const objBefore = count("memo + object prop");

    await user.type(screen.getByLabelText(/re-render the parent/i), "xy");

    expect(count("memo + function prop")).toBe(fnBefore + 2);
    expect(count("memo + object prop")).toBe(objBefore + 2);
    expect(count("memo child")).toBe(1);                 // a plain string prop is still equal
  });

  test("the Ping button updates parent state through the memoised callback", async () => {
    render(<RenderDemo />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Ping" }));
    expect(screen.getByText(/Pings: 1\./)).toBeInTheDocument();
  });
});
