import { useEffect, useState } from "react";
import { Box, Button, Paper, Typography } from "@mui/material";
import { Chess, type Square } from "chess.js";
import {
  Chessboard,
  ChessboardProvider,
  defaultPieces,
} from "react-chessboard";
import type { MoveStatus } from "../../types/puzzle";
import "./PuzzleChessboard.css";

type PuzzleChessboardProps = {
  fen: string;
  status: MoveStatus;
  orientation: "white" | "black";
  puzzleKey: string;
  onMove: (
    sourceSquare: string,
    targetSquare: string,
    promotion?: string,
  ) => boolean;
};

// react-chessboard's default animation speed (300ms) slowed down to 0.8x
// speed (i.e. 1.25x the duration) so piece-slide transitions - including
// the next-puzzle transition - read more clearly.
const ANIMATION_DURATION_MS = 300 / 0.8;
const PROMOTION_CHOICES = [
  { label: "Queen", piece: "q" },
  { label: "Rook", piece: "r" },
  { label: "Bishop", piece: "b" },
  { label: "Knight", piece: "n" },
] as const;

type PendingPromotion = {
  sourceSquare: string;
  targetSquare: string;
  color: "w" | "b";
};

const STATUS_BORDER_COLOR: Record<MoveStatus, string> = {
  idle: "#684832",
  correct: "#357a52",
  solved: "#357a52",
  incorrect: "#b64b3e",
  illegal: "#b64b3e",
};

export function PuzzleChessboard({
  fen,
  status,
  orientation,
  puzzleKey,
  onMove,
}: PuzzleChessboardProps) {
  const [pendingPromotion, setPendingPromotion] =
    useState<PendingPromotion | null>(null);

  useEffect(() => {
    setPendingPromotion(null);
  }, [puzzleKey]);

  // react-chessboard keeps internal animation bookkeeping (a "waiting for
  // animation" position + timer) that isn't fully reset when we skip an
  // animation - if that happens right before a real in-puzzle move, the
  // leftover state corrupts the next move's animation with a bogus,
  // unrelated piece slide before snapping to the correct spot. `puzzleKey`
  // (from usePuzzleEngine's `boardKey`) only changes for retry/set-switch
  // resets, forcing a full remount that resets react-chessboard's internal
  // state cleanly and snaps instantly to the new position. Advancing to the
  // next puzzle leaves `puzzleKey` unchanged, so the same board instance
  // stays mounted and animates the transition from the current position to
  // the next puzzle's starting position, same as a genuine in-puzzle move.
  const options = {
    position: fen,
    onPieceDrop: ({
      piece,
      sourceSquare,
      targetSquare,
    }: {
      piece: { pieceType: string };
      sourceSquare: string;
      targetSquare: string | null;
    }) => {
      if (!targetSquare) return false;
      const isWhitePromotion =
        piece.pieceType === "wP" && targetSquare[1] === "8";
      const isBlackPromotion =
        piece.pieceType === "bP" && targetSquare[1] === "1";
      const isLegalPromotion =
        (isWhitePromotion || isBlackPromotion) &&
        new Chess(fen)
          .moves({ square: sourceSquare as Square, verbose: true })
          .some((move) => move.to === targetSquare && move.promotion);
      if (isLegalPromotion) {
        setPendingPromotion({
          sourceSquare,
          targetSquare,
          color: piece.pieceType === "wP" ? "w" : "b",
        });
        return false;
      }
      return onMove(sourceSquare, targetSquare);
    },
    boardOrientation: orientation,
    boardStyle: {
      boxShadow: `0 0 10px 1px ${STATUS_BORDER_COLOR[status]}`,
      transition: "box-shadow 150ms ease-in-out",
    },
    allowDragging: status !== "solved" && pendingPromotion === null,
    animationDurationInMs: ANIMATION_DURATION_MS,
  };

  return (
    <ChessboardProvider options={options}>
      <div className="puzzle-chessboard">
        <Chessboard key={puzzleKey} options={options} />
        {pendingPromotion && (
          <Box className="puzzle-promotion-backdrop">
            <Paper
              className="puzzle-promotion-tray"
              elevation={8}
              role="dialog"
              aria-modal="true"
              aria-labelledby="promotion-tray-title"
            >
              <Typography
                id="promotion-tray-title"
                component="h2"
                variant="subtitle1"
                className="puzzle-promotion-tray__title"
              >
                Choose a piece to promote to
              </Typography>
              <Box className="puzzle-promotion-tray__pieces">
                {PROMOTION_CHOICES.map(({ label, piece }) => {
                  const PieceIcon =
                    defaultPieces[
                      `${pendingPromotion.color}${piece.toUpperCase()}`
                    ];
                  return (
                    <Button
                      key={piece}
                      className="puzzle-promotion-tray__choice"
                      aria-label={label}
                      onClick={() => {
                        onMove(
                          pendingPromotion.sourceSquare,
                          pendingPromotion.targetSquare,
                          piece,
                        );
                        setPendingPromotion(null);
                      }}
                    >
                      <Box className="puzzle-promotion-tray__piece">
                        <PieceIcon />
                      </Box>
                      <Typography variant="caption">{label}</Typography>
                    </Button>
                  );
                })}
              </Box>
              <Button
                size="small"
                onClick={() => setPendingPromotion(null)}
                className="puzzle-promotion-tray__cancel"
              >
                Cancel
              </Button>
            </Paper>
          </Box>
        )}
      </div>
    </ChessboardProvider>
  );
}
