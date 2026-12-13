import { render, screen } from "@testing-library/react";
import StatCard from "./StatCard";

describe("<StatCard />", () => {
  test("shows label, value and hint", () => {
    render(<StatCard label="Votes cast" value="2,332" hint="about 194 per bet" icon="check" />);
    expect(screen.getByText("Votes cast")).toBeInTheDocument();
    expect(screen.getByText("2,332")).toBeInTheDocument();
    expect(screen.getByText("about 194 per bet")).toBeInTheDocument();
  });

  test("shows a skeleton instead of the value while loading", () => {
    render(<StatCard label="Total bets" value="12" loading />);
    expect(screen.queryByText("12")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Loading")).toBeInTheDocument();
  });

  test("tone sets the accent class", () => {
    const { container } = render(<StatCard label="x" value="1" tone="lime" />);
    expect(container.firstChild).toHaveClass("stat-card", "tone-lime");
  });
});
