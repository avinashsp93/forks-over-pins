import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArrangeWhatYouSaw } from "./ArrangeWhatYouSaw";
import type { ArrangeHistoryEntry } from "../../../types/visionHistory";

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
    options: {
      position: string;
      allowDragging: boolean;
      onPieceDrop: (move: {
        piece: { isSparePiece: boolean; pieceType: string };
        sourceSquare: string;
        targetSquare: string | null;
      }) => boolean;
    };
  }) => {
    const targetPosition = useRef(options.position);
    if (options.position !== "8/8/8/8/8/8/8/8 w - - 0 1") {
      targetPosition.current = options.position;
    }

    return (
      <div
        data-testid="board-provider"
        data-position={options.position}
        data-allow-dragging={options.allowDragging}
      >
        <button
          type="button"
          onClick={() => {
            const [placement] = targetPosition.current.split(" ");
            placement.split("/").forEach((row, rowIndex) => {
              let file = 0;
              for (const piece of row) {
                if (/\d/.test(piece)) {
                  file += Number(piece);
                  continue;
                }
                options.onPieceDrop({
                  piece: {
                    isSparePiece: true,
                    pieceType:
                      piece === piece.toUpperCase()
                        ? `w${piece}`
                        : `b${piece.toUpperCase()}`,
                  },
                  sourceSquare: "spare",
                  targetSquare: `${"abcdefgh"[file]}${8 - rowIndex}`,
                });
                file += 1;
              }
            });
          }}
        >
          Place target position
        </button>
        {children}
      </div>
    );
  },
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
  SparePiece: () => <span data-testid="draggable-spare-piece" />,
  defaultPieces: Object.fromEntries(
    "wK wQ wR wB wN wP bK bQ bR bB bN bP"
      .split(" ")
      .map((piece) => [piece, () => <svg data-testid="static-flight-piece" />]),
  ),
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
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(board.getAttribute("data-allow-dragging")).toBe("false");
    expect(board.getAttribute("data-position")).not.toBe(emptyPosition);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(board.getAttribute("data-allow-dragging")).toBe("true");
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    fireEvent.click(screen.getByRole("button", { name: "Reveal answer" }));
    expect(board.getAttribute("data-position")).toBe(emptyPosition);
    expect(screen.getAllByTestId("reveal-flight").length).toBeGreaterThan(0);
    expect(screen.getAllByTestId("draggable-spare-piece")).toHaveLength(12);
    expect(screen.getAllByTestId("static-flight-piece").length).toBeGreaterThan(
      0,
    );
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

  it("continues to the next position after perfect recall", async () => {
    vi.useFakeTimers();
    render(<ArrangeTestHarness />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: /Preview duration/i }),
      {
        target: { value: "1" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    const targetPosition = boardPosition(screen.getByTestId("board-provider"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Place target position" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));

    expect(screen.getByText("Perfect recall!")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next position" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try another position" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try this position again" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next position" }));
    expect(screen.getByText("Memorize — 1s")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "In progress — Exercise 2" }),
    ).toBeInTheDocument();
    const nextTargetPosition = boardPosition(
      screen.getByTestId("board-provider"),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Solved — Exercise 1" }),
    );
    expect(screen.getByText("Previous attempt")).toBeInTheDocument();
    expect(boardPosition(screen.getByTestId("board-provider"))).toBe(
      targetPosition,
    );
    expect(screen.getByTestId("board-provider")).toHaveAttribute(
      "data-allow-dragging",
      "false",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try this again" }));
    expect(screen.getByText("Memorize — 1s")).toBeInTheDocument();
    expect(boardPosition(screen.getByTestId("board-provider"))).toBe(
      targetPosition,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Place target position" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));
    fireEvent.click(screen.getByRole("button", { name: "Next position" }));
    expect(
      screen.getByRole("button", { name: "In progress — Exercise 2" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      screen.queryByRole("button", { name: "In progress — Exercise 3" }),
    ).not.toBeInTheDocument();
    expect(boardPosition(screen.getByTestId("board-provider"))).toBe(
      nextTargetPosition,
    );
  });

  it("starts from the setup screen with a clear opening action", () => {
    render(<ArrangeTestHarness />);

    expect(
      screen.getByRole("button", { name: "Start game" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show position" }),
    ).not.toBeInTheDocument();
  });

  it("shows a submitted position in history before offering replay", async () => {
    vi.useFakeTimers();
    render(<ArrangeTestHarness />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: /Preview duration/i }),
      {
        target: { value: "1" },
      },
    );
    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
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

    expect(screen.getByText("Previous attempt")).toBeInTheDocument();
    expect(screen.queryByText("Memorize — 1s")).not.toBeInTheDocument();
    expect(boardPosition(screen.getByTestId("board-provider"))).toBe(
      "8/8/8/8/8/8/8/8 w - - 0 1",
    );
    expect(
      screen.getByRole("button", { name: "Try this again" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Jump to next puzzle" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Try this again" }));
    expect(screen.getByText("Memorize — 1s")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "In progress — Exercise 1" }),
    ).toHaveAttribute("aria-current", "true");
    expect(boardPosition(screen.getByTestId("board-provider"))).toBe(
      targetPosition,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit position" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(
      screen.getByRole("button", { name: "Missed — Exercise 1" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Missed — Exercise 2" }),
    ).not.toBeInTheDocument();
  });
});

function boardPosition(board: HTMLElement) {
  return board.getAttribute("data-position");
}
