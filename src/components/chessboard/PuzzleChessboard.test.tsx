import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PuzzleChessboard } from "./PuzzleChessboard";

vi.mock("react-chessboard", () => ({
  ChessboardProvider: ({ children }: { children: import("react").ReactNode }) => (
    <>{children}</>
  ),
  defaultPieces: Object.fromEntries(
    ["wQ", "wR", "wB", "wN", "bQ", "bR", "bB", "bN"].map((piece) => [
      piece,
      () => <svg data-piece={piece} />,
    ]),
  ),
  Chessboard: ({
    options,
  }: {
    options: {
      onPieceDrop: (move: {
        piece: { pieceType: string };
        sourceSquare: string;
        targetSquare: string;
      }) => boolean;
    };
  }) => (
    <>
      <button
        type="button"
        onClick={() =>
          options.onPieceDrop({
            piece: { pieceType: "wP" },
            sourceSquare: "a7",
            targetSquare: "a8",
          })
        }
      >
        Drop white pawn
      </button>
      <button
        type="button"
        onClick={() =>
          options.onPieceDrop({
            piece: { pieceType: "bP" },
            sourceSquare: "a2",
            targetSquare: "a1",
          })
        }
      >
        Drop black pawn
      </button>
    </>
  ),
}));

describe("PuzzleChessboard", () => {
  it("shows a four-piece tray and sends the selected promotion", async () => {
    const onMove = vi.fn(() => true);
    render(
      <PuzzleChessboard
        fen="8/P7/8/8/8/8/8/4k2K w - - 0 1"
        status="idle"
        orientation="white"
        puzzleKey="test"
        onMove={onMove}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Drop white pawn" }));
    expect(
      screen.getByRole("heading", { name: "Choose a piece to promote to" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Knight" }));
    expect(onMove).toHaveBeenCalledWith("a7", "a8", "n");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not attempt a move if promotion selection is dismissed", () => {
    const onMove = vi.fn(() => true);
    render(
      <PuzzleChessboard
        fen="8/P7/8/8/8/8/8/4k2K w - - 0 1"
        status="idle"
        orientation="white"
        puzzleKey="test"
        onMove={onMove}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Drop white pawn" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onMove).not.toHaveBeenCalled();
  });

  it("shows pieces matching the black pawn's color", () => {
    const onMove = vi.fn(() => true);
    render(
      <PuzzleChessboard
        fen="8/8/8/8/8/8/p7/4k2K b - - 0 1"
        status="idle"
        orientation="black"
        puzzleKey="test"
        onMove={onMove}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Drop black pawn" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.querySelector('[data-piece="bQ"]')).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Rook" }));
    expect(onMove).toHaveBeenCalledWith("a2", "a1", "r");
  });
});
