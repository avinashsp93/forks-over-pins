import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "./Header";

const clerkState = vi.hoisted(() => ({ isSignedIn: false }));

vi.mock("@clerk/clerk-react", () => ({
  SignedOut: ({ children }: { children: ReactNode }) =>
    clerkState.isSignedIn ? null : children,
  SignedIn: ({ children }: { children: ReactNode }) =>
    clerkState.isSignedIn ? children : null,
  SignInButton: ({ children }: { children: ReactNode }) => children,
  SignUpButton: ({ children }: { children: ReactNode }) => children,
  UserButton: () => <button type="button">Account profile</button>,
}));

describe("Header account controls", () => {
  beforeEach(() => {
    clerkState.isSignedIn = false;
  });

  it("shows sign-in and sign-up controls while signed out", () => {
    render(
      <Header
        activeSet="mate_in_1"
        onSelectSet={vi.fn()}
        activeView="checkmates"
        onSelectView={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign up" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Account profile" }),
    ).not.toBeInTheDocument();
  });

  it("shows the Clerk user control while signed in", () => {
    clerkState.isSignedIn = true;
    render(
      <Header
        activeSet="mate_in_1"
        onSelectSet={vi.fn()}
        activeView="checkmates"
        onSelectView={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Account profile" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Sign up" })).toBeNull();
  });

  it("uses only the dark navbar logo", () => {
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
    ]);
    expect(
      screen.queryByRole("heading", { name: "Forks Over Pins" }),
    ).not.toBeInTheDocument();
  });
});
