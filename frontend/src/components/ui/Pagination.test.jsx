import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Pagination from "./Pagination";

describe("<Pagination />", () => {
  test("renders nothing when there is only one page", () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  test("marks the current page and disables Previous on page 1", () => {
    render(<Pagination page={1} totalPages={3} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  test("clicking calls onChange with the right page", async () => {
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(<Pagination page={2} totalPages={3} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await user.click(screen.getByRole("button", { name: "1" }));
    expect(onChange.mock.calls).toEqual([[3], [1]]);
  });

  test("long lists show first/last pages with ellipses", () => {
    render(<Pagination page={10} totalPages={20} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "20" })).toBeInTheDocument();
    expect(screen.getAllByText("…")).toHaveLength(2);
  });
});
