import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

describe("Header account menu", () => {
  it("opens the Guest account menu with profile, settings, and sign-out items", () => {
    render(
      <Header
        activeSet="mate_in_1"
        onSelectSet={vi.fn()}
        activeView="checkmates"
        onSelectView={vi.fn()}
      />,
    );

    const accountButton = screen.getByRole("button", {
      name: "Account menu for Guest",
    });
    expect(accountButton).toHaveTextContent("Guest");
    expect(accountButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.mouseEnter(accountButton);
    expect(accountButton).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(accountButton);

    expect(accountButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Profile" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Profile" }));

    expect(accountButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menuitem", { name: "Profile" })).not.toBeInTheDocument();
  });

  it("uses the dark navbar logo and light page logo", () => {
    render(
      <Header
        activeSet="mate_in_1"
        onSelectSet={vi.fn()}
        activeView="checkmates"
        onSelectView={vi.fn()}
      />,
    );

    expect(
      screen.getAllByRole("img", { name: "Forks Over Pins" }).map((image) =>
        image.getAttribute("src"),
      ),
    ).toEqual([
      "/forks-over-pins-dark-mode.svg",
      "/forks-over-pins-light-mode.svg",
    ]);
    expect(
      screen.getByRole("heading", { name: "Forks Over Pins" }),
    ).toBeInTheDocument();
  });
});
