import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReplicateMoves } from "./ReplicateMoves";
import type { ReplicateHistoryEntry } from "../../../types/visionHistory";

const openingLine = [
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
];
const testDatasets = {
  entries: [
    {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      moves: openingLine,
      name: "C41 - Philidor Defense: Exchange Variation #2",
    },
    {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      moves: openingLine,
      name: "Alternative opening",
    },
  ],
  middlegame: [
    {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      moves: openingLine,
    },
  ],
  endgame: [
    {
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      moves: openingLine,
    },
  ],
};

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const file = String(input);
      return {
        ok: true,
        status: 200,
        json: async () =>
          file.includes("replicate-openings")
            ? { entries: testDatasets.entries }
            : {
                middlegame: testDatasets.middlegame,
                endgame: testDatasets.endgame,
              },
      };
    }),
  );
});

function ReplicateTestHarness() {
  const [history, setHistory] = useState<ReplicateHistoryEntry[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  return (
    <ReplicateMoves
      history={history}
      setHistory={setHistory}
      activeHistoryId={activeHistoryId}
      setActiveHistoryId={setActiveHistoryId}
    />
  );
}

vi.mock("react-chessboard", () => ({
  Chessboard: ({
    options,
  }: {
    options: {
      allowDragging: boolean;
      onPieceDrop: (move: {
        piece: { pieceType: string };
        sourceSquare: string;
        targetSquare: string;
      }) => boolean;
    };
  }) =>
    options.allowDragging ? (
      <button
        type="button"
        onClick={() =>
          options.onPieceDrop({
            piece: { pieceType: "wQ" },
            sourceSquare: "a1",
            targetSquare: "a1",
          })
        }
      >
        Try illegal move
      </button>
    ) : null,
}));

describe("ReplicateMoves", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("shows the planned notation, highlights the move being previewed, then hides it", async () => {
    vi.useFakeTimers();
    render(<ReplicateTestHarness />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText("Streak: 0")).toBeInTheDocument();
    const settings = screen.getByRole("group", { name: "Exercise settings" });
    expect(
      within(settings).getByRole("combobox", { name: "Starting position" }),
    ).toBeInTheDocument();
    expect(
      within(settings).getByRole("combobox", { name: "Animation speed" }),
    ).toBeInTheDocument();
    const moveCount = within(settings).getByRole("slider", {
      name: "Number of moves",
    });
    expect(moveCount).toHaveAttribute("aria-valuemin", "3");
    expect(moveCount).toHaveAttribute("aria-valuemax", "10");
    expect(moveCount).toHaveAttribute("aria-valuenow", "5");
    const notationHeading = screen.getByRole("heading", {
      name: /Move sequence/,
    });
    expect(screen.getByTestId("replicate-move-chips")).toHaveStyle({
      display: "flex",
      flexWrap: "wrap",
    });
    expect(
      notationHeading.parentElement?.querySelectorAll(".MuiChip-root"),
    ).toHaveLength(5);

    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "Animation speed" }),
    );
    fireEvent.click(screen.getByRole("option", { name: "Fast" }));
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
    expect(
      document.querySelector(".MuiChip-colorSecondary"),
    ).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 300);
    });
    expect(
      screen.queryByRole("heading", { name: /Move sequence/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps the prepared sequence stable while editing settings and applies them on Start", async () => {
    vi.useFakeTimers();
    render(<ReplicateTestHarness />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const panel = screen.getByTestId("replicate-sequence-panel");
    const notationHeading = screen.getByRole("heading", {
      name: /Move sequence/,
    });
    expect(notationHeading).toHaveStyle({
      display: "-webkit-box",
      height: "36px",
      lineHeight: "18px",
    });
    expect(screen.getByTestId("replicate-move-chips")).toHaveStyle({
      maxHeight: "92px",
    });
    expect(
      within(
        screen.getByRole("group", { name: "Exercise settings" }),
      ).getByText("Number of moves"),
    ).toHaveStyle({ whiteSpace: "nowrap" });
    const startingPosition = within(
      screen.getByRole("group", { name: "Exercise settings" }),
    ).getByRole("combobox", { name: "Starting position" });
    fireEvent.mouseDown(startingPosition);
    fireEvent.click(screen.getByRole("option", { name: "Endgame position" }));
    expect(startingPosition).toHaveTextContent("Endgame");

    const moveCount = screen.getByRole("slider", { name: "Number of moves" });
    const preparedMoves = Array.from(
      notationHeading.parentElement!.querySelectorAll(".MuiChip-label"),
      (chip) => chip.textContent,
    );
    act(() => fireEvent.keyDown(moveCount, { key: "End" }));

    expect(moveCount).toHaveAttribute("aria-valuenow", "10");
    expect(screen.getByText("Ready!")).toBeInTheDocument();
    expect(screen.queryByText("Loading exercises")).not.toBeInTheDocument();
    expect(screen.queryByText("10 moves")).not.toBeInTheDocument();
    expect(notationHeading).toHaveTextContent("Philidor Defense");
    expect(
      Array.from(
        notationHeading.parentElement!.querySelectorAll(".MuiChip-label"),
        (chip) => chip.textContent,
      ),
    ).toEqual(preparedMoves);
    const selectedCount = moveCount
      .closest(".MuiSlider-root")
      ?.querySelector(".MuiSlider-valueLabel");
    expect(selectedCount).toHaveTextContent("10");
    expect(selectedCount).toHaveClass("MuiSlider-valueLabelOpen");
    expect(selectedCount).toHaveStyle({
      top: "calc(100% + 4px)",
      transform: "translateY(0) scale(1)",
    });
    expect(
      screen.getByText("Number of moves").parentElement,
    ).toHaveStyle({ marginTop: "-10px" });
    expect(
      screen.getByRole("button", { name: "Start" }).parentElement,
    ).toHaveStyle({ paddingTop: "24px" });
    expect(screen.getByRole("button", { name: "Start" })).toHaveClass(
      "MuiButton-fullWidth",
    );
    expect(screen.getByTestId("replicate-sequence-panel")).toBe(panel);
    expect(panel).toHaveStyle({ height: "150px" });

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByRole("heading", { name: /Endgame position — Move sequence/ }),
    ).toBeInTheDocument();
    expect(
      screen
        .getByTestId("replicate-move-chips")
        .querySelectorAll(".MuiChip-label"),
    ).toHaveLength(10);
  });

  it("extends the selected opening when the move count increases", async () => {
    vi.useFakeTimers();
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    render(<ReplicateTestHarness />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const moveCount = screen.getByRole("slider", { name: "Number of moves" });
    expect(
      screen.getByRole("heading", { name: /Philidor Defense/ }),
    ).toBeInTheDocument();
    act(() => fireEvent.keyDown(moveCount, { key: "End" }));
    random.mockReturnValue(0.99);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(
      screen.getByRole("heading", { name: /Philidor Defense/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Alternative opening/ })).toBeNull();
    expect(
      screen
        .getByTestId("replicate-move-chips")
        .querySelectorAll(".MuiChip-label"),
    ).toHaveLength(10);
  });

  it("starts a new exercise after a failed attempt when jump-to-next is enabled", async () => {
    vi.useFakeTimers();
    render(<ReplicateTestHarness />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const plannedSequence = Array.from(
      screen
        .getByRole("heading", { name: /Move sequence/ })
        .parentElement!.querySelectorAll(".MuiChip-label"),
      (chip) => chip.textContent,
    );

    fireEvent.mouseDown(
      screen.getByRole("combobox", { name: "Animation speed" }),
    );
    fireEvent.click(screen.getByRole("option", { name: "Fast" }));
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Jump to next puzzle" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350 + 5 * 300);
    });
    fireEvent.click(screen.getByRole("button", { name: "Try illegal move" }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(900);
    });
    expect(screen.getByText("Watch the sequence")).toBeInTheDocument();
    expect(screen.getByText("Animation playing…")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Missed — Exercise 1" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Missed — Exercise 1" }),
    );
    expect(
      screen.getByRole("button", { name: "In progress — Exercise 1" }),
    ).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Animation playing…")).toBeInTheDocument();
    expect(
      Array.from(
        screen
          .getByRole("heading", { name: /Move sequence/ })
          .parentElement!.querySelectorAll(".MuiChip-label"),
        (chip) => chip.textContent,
      ),
    ).toEqual(plannedSequence);
  });
});
