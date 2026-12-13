import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BarChart from "./BarChart";

const data = [
  { label: "Academics", value: 800 },
  { label: "Campus Drama", value: 400 },
  { label: "Sports", value: 0 }
];

describe("<BarChart />", () => {
  test("bar widths share one scale: the biggest value is 100%", () => {
    render(<BarChart title="Votes by category" data={data} />);
    const widths = screen.getAllByTestId("bar-fill").map(bar => bar.style.width);
    expect(widths).toEqual(["100%", "50%", "0%"]);
  });

  test("each row is labelled for screen readers and has a tooltip with its share", () => {
    render(<BarChart title="Votes by category" data={data} />);
    const row = screen.getByLabelText("Academics: 800");
    expect(within(row).getByRole("tooltip")).toHaveTextContent("Academics: 800 (67% of total)");
  });

  test("the Table button shows the same numbers as a table", async () => {
    render(<BarChart title="Votes by category" data={data} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Table" }));
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(4);          // header + 3
    expect(within(table).getByText("33%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Chart" })).toHaveAttribute("aria-pressed", "true");
  });

  test("custom number format, empty and loading states", () => {
    const { rerender } = render(<BarChart title="T" data={[{ label: "a", value: 5 }]} formatValue={v => v + " pts"} />);
    expect(screen.getByText("5 pts")).toBeInTheDocument();

    rerender(<BarChart title="T" data={[]} emptyText="Nobody yet." />);
    expect(screen.getByText("Nobody yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    rerender(<BarChart title="T" data={[]} loading />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });
});
