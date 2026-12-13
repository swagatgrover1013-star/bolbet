import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DataTable from "./DataTable";

const columns = [
  { key: "name", label: "Name" },
  { key: "votes", label: "Votes", align: "right", defaultDirection: "desc" },
  { key: "note", label: "Note", sortable: false }
];
const rows = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: "Bet " + (i + 1), votes: (i * 7) % 12, note: "n" }));

const firstColumn = () => screen.getAllByRole("row").slice(1).map(r => within(r).getAllByRole("cell")[0].textContent);

describe("<DataTable />", () => {
  test("shows one page of rows and a row counter", () => {
    render(<DataTable columns={columns} rows={rows} pageSize={5} />);
    expect(screen.getAllByRole("row")).toHaveLength(6);                 // header + 5
    expect(screen.getByText("Rows 1–5 of 12")).toBeInTheDocument();
  });

  test("clicking a header sorts; clicking again reverses; aria-sort follows", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} rows={rows} pageSize={20} />);
    const votesHeader = screen.getByRole("columnheader", { name: /votes/i });
    expect(votesHeader).toHaveAttribute("aria-sort", "none");

    await user.click(within(votesHeader).getByRole("button"));
    expect(votesHeader).toHaveAttribute("aria-sort", "descending");      // defaultDirection
    const votes = screen.getAllByRole("row").slice(1).map(r => Number(within(r).getAllByRole("cell")[1].textContent));
    expect(votes).toEqual([...votes].sort((a, b) => b - a));

    await user.click(within(votesHeader).getByRole("button"));
    expect(votesHeader).toHaveAttribute("aria-sort", "ascending");
  });

  test("text sorts naturally (Bet 2 before Bet 10)", async () => {
    render(<DataTable columns={columns} rows={rows} pageSize={20} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /name/i }));
    expect(firstColumn().slice(0, 3)).toEqual(["Bet 1", "Bet 2", "Bet 3"]);
  });

  test("non-sortable columns have no button", () => {
    render(<DataTable columns={columns} rows={rows} />);
    const noteHeader = screen.getByRole("columnheader", { name: "Note" });
    expect(within(noteHeader).queryByRole("button")).not.toBeInTheDocument();
  });

  test("paging, and going back to page 1 when the rows change", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DataTable columns={columns} rows={rows} pageSize={5} />);
    await user.click(screen.getByRole("button", { name: "3" }));
    expect(screen.getByText("Rows 11–12 of 12")).toBeInTheDocument();

    rerender(<DataTable columns={columns} rows={rows.slice(0, 7)} pageSize={5} />);
    expect(screen.getByText("Rows 1–5 of 7")).toBeInTheDocument();
  });

  test("custom render and empty message", () => {
    const withRender = [{ key: "name", label: "Name", render: r => <b>{r.name.toUpperCase()}</b> }];
    const { rerender } = render(<DataTable columns={withRender} rows={rows.slice(0, 1)} />);
    expect(screen.getByText("BET 1").tagName).toBe("B");
    rerender(<DataTable columns={withRender} rows={[]} emptyText="No bets here." />);
    expect(screen.getByText("No bets here.")).toBeInTheDocument();
    expect(screen.getByText("0 rows")).toBeInTheDocument();
  });
});
