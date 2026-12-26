import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArrangeWhatYouSaw } from "./ArrangeWhatYouSaw";
import type { ArrangeHistoryEntry } from "../../types/visionHistory";

function ArrangeTestHarness() {
  const [history, setHistory] = useState<ArrangeHistoryEntry[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  return (
    <ArrangeWhatYouSaw
      history={history}
      setHistory={setHistory}
      activeHistoryId={activeHistoryId}
      setActiveHistoryId={setActiveHistoryId}
    />
  );
}

vi.mock("react-chessboard", () => ({
  ChessboardProvider: ({
    children,
    options,
  }: {
    children: import("react").ReactNode;
    options: { position: string; allowDragging: boolean };
  }) => (
    <div
      data-testid="board-provider"
      data-position={options.position}
      data-allow-dragging={options.allowDragging}
    >
      {children}
    </div>
  ),
  Chessboard: () => (
    <div>
      {Array.from({ length: 64 }, (_, index) => (
        <div
          data-square={`${"abcdefgh"[index % 8]}${8 - Math.floor(index / 8)}`}
          key={index}
        />
      ))}
    </div>
  ),
  SparePiece: () => null,
}));

describe("ArrangeWhatYouSaw", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reveals a failed position and can jump to the next round", async () => {
    vi.useFakeTimers();
    render(<ArrangeTestHarness />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: /Preview duration/i }),
      {
        target: { value: "1" },
      },
    );
    const board = screen.getByTestId("board-provider");
    const emptyPosition = board.getAttribute("data-position");
    fireEvent.click(screen.getByRole("button", { name: "Show position" }));
    expect(board.getAttribute("data-allow-dragging")).toBe("false");
    expect(board.getAttribute("data-position")).not.toBe(emptyPosition);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(board.getAttribute("data-allow-dragging")).toBe("true");
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    expect(screen.getByRole("alert")).toHaveClass("MuiAlert-colorError");
    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    expect(screen.getAllByTestId("reveal-flight").length).toBeGreaterThan(0);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(650);
    });
    expect(board.getAttribute("data-position")).not.toBe(emptyPosition);
    expect(
      screen.queryByRole("button", { name: "Reveal answer" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Jump to next puzzle" }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(900);
    });

    expect(screen.getByText("Memorize — 1s")).toBeInTheDocument();
  });

  it("records each round and replays a selected round in place", async () => {
    vi.useFakeTimers();
    render(<ArrangeTestHarness />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: /Preview duration/i }),
      {
        target: { value: "1" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Show position" }));
    const targetPosition = boardPosition(screen.getByTestId("board-provider"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));

    const missedEntry = screen.getByRole("button", {
      name: "Missed — Exercise 1",
    });
    expect(missedEntry).toBeInTheDocument();
    fireEvent.click(missedEntry);

    expect(screen.getByText("Memorize — 1s")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "In progress — Exercise 1" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      screen.getByTestId("board-provider").getAttribute("data-position"),
    ).toBe(targetPosition);
  });
});

function boardPosition(board: HTMLElement) {
  return board.getAttribute("data-position");
}
