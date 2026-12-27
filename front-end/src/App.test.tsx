import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import type { ReactNode } from "react";
import App from "./App";

const clerkState = vi.hoisted(() => ({ isSignedIn: false }));

vi.mock("@clerk/react", () => ({
  Show: ({
    when,
    children,
  }: {
    when: "signed-in" | "signed-out";
    children: ReactNode;
  }) =>
    (when === "signed-in") === clerkState.isSignedIn ? children : null,
  SignInButton: ({ children }: { children: ReactNode }) => children,
  SignUpButton: ({ children }: { children: ReactNode }) => children,
  UserButton: () => <button type="button">Account profile</button>,
  SignIn: () => null,
  SignUp: () => null,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("App", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          entries: [
            {
              fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
              moves: [
                "e2e4",
                "e7e5",
                "g1f3",
                "b8c6",
                "f1b5",
                "a7a6",
                "b5a4",
                "g8f6",
                "e1g1",
                "f8e7",
                "f1e1",
                "b7b5",
                "a4b3",
                "d7d6",
                "c2c3",
                "e8g8",
                "h2h3",
                "c8b7",
                "d2d4",
                "c6a5",
              ],
              name: "Test opening",
            },
          ],
        }),
      })),
    );
  });

  it("renders navbar branding and the initial puzzle description", () => {
    render(<App />);
    expect(
      screen.getAllByRole("img", { name: "Forks Over Pins" }).map((image) =>
        image.getAttribute("src"),
      ),
    ).toEqual(["/forks-over-pins-dark-mode.svg"]);
    expect(screen.getByText(/White to move\. Mate in 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Puzzle 1 \/ \d+/i)).toBeInTheDocument();
  });

  it("opens the puzzle-set selector on hover, not click", () => {
    render(<App />);
    const selector = screen.getByRole("button", { name: /Checkmates in/i });
    fireEvent.click(selector);
    expect(
      screen.queryByRole("menuitem", { name: "Mate in 1" }),
    ).not.toBeInTheDocument();
    fireEvent.mouseEnter(selector);
    expect(
      screen.getByRole("menuitem", { name: "Mate in 1" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Mate in 2" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Mate in 3" }),
    ).toBeInTheDocument();
  });

  it("keeps the dropdown open while the pointer moves into it", () => {
    vi.useFakeTimers();
    render(<App />);
    const selector = screen.getByRole("button", { name: /Checkmates in/i });
    fireEvent.mouseEnter(selector);
    const option = screen.getByRole("menuitem", { name: "Mate in 1" });

    fireEvent.mouseLeave(selector);
    fireEvent.mouseEnter(option);
    act(() => vi.advanceTimersByTime(400));

    expect(selector).toHaveAttribute("aria-expanded", "true");
    expect(option).toBeInTheDocument();
  });

  it("navigates to Arrange what you saw", () => {
    render(<App />);
    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Arrange what you saw" }),
    );
    expect(
      screen.getByRole("heading", { name: "Arrange what you saw" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Streak: 0")).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: /Number of pieces/i }),
    ).toHaveAttribute("aria-valuenow", "12");
    expect(screen.getByText("Black pieces")).toBeInTheDocument();
    expect(screen.getByText("White pieces")).toBeInTheDocument();
    expect(
      document.querySelector(".arrange-training__board-layout"),
    ).toHaveClass("arrange-training__board-layout--side-trays");

    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(screen.getByText("Black pieces")).toBeInTheDocument();
    expect(screen.getByText("White pieces")).toBeInTheDocument();
    expect(
      document.querySelector(".arrange-training__board-layout"),
    ).toHaveClass("arrange-training__board-layout--side-trays");
  });

  it("navigates to Replicate moves", async () => {
    render(<App />);
    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Replicate moves" }));
    expect(
      screen.getByRole("heading", { name: "Replicate moves" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Jump to next puzzle" }),
    ).toBeInTheDocument();
    await screen.findByRole("heading", { name: /Move sequence/ });
  });

  it("keeps Arrange history when navigating between modules", async () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Arrange what you saw" }),
    );

    fireEvent.keyDown(
      screen.getByRole("slider", { name: /Preview duration/i }),
      { key: "Home" },
    );
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));
    expect(
      screen.getByRole("button", { name: "Missed — Exercise 1" }),
    ).toBeInTheDocument();

    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Replicate moves" }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByRole("heading", { name: /Move sequence/ }),
    ).toBeInTheDocument();
    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Arrange what you saw" }),
    );

    expect(
      screen.getByRole("button", { name: "Missed — Exercise 1" }),
    ).toBeInTheDocument();
  });
  it("updates the URL when switching training modules and responds to browser history", () => {
    render(<App />);

    fireEvent.mouseEnter(
      screen.getByRole("button", { name: /Vision Training/i }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Arrange what you saw" }),
    );

    expect(window.location.pathname).toBe("/vision/arrange-what-you-saw");
    expect(
      screen.getByRole("heading", { name: "Arrange what you saw" }),
    ).toBeInTheDocument();

    act(() => {
      window.history.pushState(null, "", "/vision/replicate-moves");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(
      screen.getByRole("heading", { name: "Replicate moves" }),
    ).toBeInTheDocument();
  });

  it("opens the requested training module from its URL", () => {
    window.history.replaceState(null, "", "/vision/who-guards-whom");
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Who’s Guarding Whom?" }),
    ).toBeInTheDocument();
  });

});