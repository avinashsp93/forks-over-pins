import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { Chessboard, ChessboardProvider, SparePiece } from "react-chessboard";
import { TrainingLayout } from "../TrainingLayout";
import "./ArrangeWhatYouSaw.css";

const FILES = "abcdefgh";

type Phase = "setup" | "preview" | "recall" | "result";
type Position = Record<string, string>;
type PieceToken = { id: string; piece: string };

function positionToFen(position: Position) {
  const rows: string[] = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    let empty = 0;
    let row = "";

    for (let file = 0; file < 8; file += 1) {
      const piece = position[`${FILES[file]}${rank}`];
      if (piece) {
        if (empty > 0) row += empty;
        row += piece;
        empty = 0;
      } else {
        empty += 1;
      }
    }

    if (empty > 0) row += empty;
    rows.push(row);
  }

  return `${rows.join("/")} w - - 0 1`;
}

const UNIQUE_PIECES = [
  "K",
  "Q",
  "R",
  "B",
  "N",
  "P",
  "k",
  "q",
  "r",
  "b",
  "n",
  "p",
];

function createRandomPosition(pieceCount: number) {
  const shuffledPieces = [...UNIQUE_PIECES];
  for (let index = shuffledPieces.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffledPieces[index], shuffledPieces[randomIndex]] = [
      shuffledPieces[randomIndex],
      shuffledPieces[index],
    ];
  }

  const selected = shuffledPieces.slice(0, pieceCount);
  const squares = Array.from(
    { length: 64 },
    (_, index) => `${FILES[index % 8]}${8 - Math.floor(index / 8)}`,
  );
  for (let index = squares.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [squares[index], squares[randomIndex]] = [
      squares[randomIndex],
      squares[index],
    ];
  }

  const position: Position = {};
  selected.forEach((piece, index) => {
    position[squares[index]] = piece;
  });

  return position;
}

const PIECE_ORDER = [
  "wK",
  "wQ",
  "wR",
  "wB",
  "wN",
  "wP",
  "bK",
  "bQ",
  "bR",
  "bB",
  "bN",
  "bP",
];

function fenPieceForBoardPiece(piece: string) {
  const fenType = piece.slice(1);
  return piece.startsWith("w") ? fenType : fenType.toLowerCase();
}

function createPiecePool(_position: Position): PieceToken[] {
  return PIECE_ORDER.map((piece) => ({ id: piece, piece }));
}

function countMatchingSquares(target: Position, answer: Position) {
  let matches = 0;
  for (const [square, piece] of Object.entries(target)) {
    if (answer[square] === piece) matches += 1;
  }
  return matches;
}

export function ArrangeWhatYouSaw() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [duration, setDuration] = useState(5);
  const [pieceCount, setPieceCount] = useState(12);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [target, setTarget] = useState<Position>(() =>
    createRandomPosition(12),
  );
  const [answer, setAnswer] = useState<Position>({});
  const [piecePool, setPiecePool] = useState<PieceToken[]>(() =>
    createPiecePool({}),
  );
  const [removeMode, setRemoveMode] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (phase !== "preview") return;

    if (secondsLeft <= 0) {
      setAnswer({});
      setPiecePool(createPiecePool(target));
      setRemoveMode(false);
      setPhase("recall");
      return;
    }

    const timer = window.setTimeout(
      () => setSecondsLeft((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [phase, secondsLeft, target]);

  const startRound = () => {
    const safeDuration = Math.min(60, Math.max(1, duration));
    const safePieceCount = Math.min(12, Math.max(1, pieceCount));
    setDuration(safeDuration);
    setPieceCount(safePieceCount);
    setSecondsLeft(safeDuration);
    const nextTarget = createRandomPosition(safePieceCount);
    setTarget(nextTarget);
    setAnswer({});
    setPiecePool(createPiecePool({}));
    setRemoveMode(false);
    setScore(0);
    setPhase("preview");
  };

  const onPieceDrop = ({
    piece,
    sourceSquare,
    targetSquare,
  }: {
    piece: { isSparePiece: boolean; pieceType: string };
    sourceSquare: string;
    targetSquare: string | null;
  }) => {
    if (phase !== "recall") return false;

    setAnswer((current) => {
      const next = { ...current };
      const isSparePiece = piece.isSparePiece || sourceSquare === "spare";

      if (!targetSquare) {
        if (!isSparePiece) delete next[sourceSquare];
        return next;
      }

      const movingPiece = fenPieceForBoardPiece(piece.pieceType);
      if (!isSparePiece) delete next[sourceSquare];
      next[targetSquare] = movingPiece;
      return next;
    });

    return true;
  };

  const onSquareClick = ({
    piece,
    square,
  }: {
    piece: { pieceType: string } | null;
    square: string;
  }) => {
    if (!removeMode || phase !== "recall" || !piece) return;
    setAnswer((current) => {
      const next = { ...current };
      delete next[square];
      return next;
    });
  };

  const submitAnswer = () => {
    const nextScore = countMatchingSquares(target, answer);
    setScore(nextScore);
    setStreak((current) => (nextScore === pieceCount ? current + 1 : 0));
    setPhase("result");
  };

  const boardPosition =
    phase === "preview" ? positionToFen(target) : positionToFen(answer);

  const whitePool = piecePool.filter(({ piece }) => piece.startsWith("w"));
  const blackPool = piecePool.filter(({ piece }) => piece.startsWith("b"));

  const status =
    phase === "preview"
      ? `Memorize — ${secondsLeft}s`
      : phase === "recall"
        ? "Arrange the pieces"
        : phase === "result"
          ? "Round complete"
          : "Ready";
  const resultSquareStyles: Record<string, CSSProperties> =
    phase === "result"
      ? Object.fromEntries(
          Object.entries(answer).map(([square, piece]) => [
            square,
            {
              backgroundColor:
                target[square] === piece ? "#dff2e4" : "#fde2df",
            },
          ]),
        )
      : {};

  return (
    <TrainingLayout
      title="Arrange what you saw"
      description="Memorize a chess position, then place the pieces back on their original squares."
      streak={streak}
      status={status}
      board={
        <ChessboardProvider
          options={{
            position: boardPosition,
            boardOrientation: "white",
            allowDragging: phase === "recall",
            allowDragOffBoard: true,
            squareStyles: resultSquareStyles,
            onPieceDrop,
            onSquareClick,
            boardStyle: { boxShadow: "0 0 10px 1px #3a3a3a" },
          }}
        >
          <Box className="arrange-training__board-layout arrange-training__board-layout--with-trays">
            <Box className="arrange-training__tray arrange-training__tray--black">
              <Box className="arrange-training__tray-pieces">
                {blackPool.map((token) => (
                  <Box
                    className="arrange-training__spare-piece"
                    key={token.id}
                  >
                    <SparePiece pieceType={token.piece} />
                  </Box>
                ))}
              </Box>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                Black pieces
              </Typography>
            </Box>

            <Box className="arrange-training__board">
              <Chessboard key={phase} />
            </Box>

            <Box className="arrange-training__tray arrange-training__tray--white">
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                White pieces
              </Typography>
              <Box className="arrange-training__tray-pieces">
                {whitePool.map((token) => (
                  <Box
                    className="arrange-training__spare-piece"
                    key={token.id}
                  >
                    <SparePiece pieceType={token.piece} />
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </ChessboardProvider>
      }
    >
      {phase === "preview" && (
        <Alert severity="info">
          Study the board. The pieces will disappear when the countdown ends.
        </Alert>
      )}
      {phase === "recall" && (
        <>
          <Alert severity="info">
            Drag every piece onto its memorized square, then submit.
          </Alert>
          <FormControlLabel
            control={
              <Switch
                checked={removeMode}
                onChange={() => setRemoveMode((current) => !current)}
              />
            }
            label="Remove piece mode"
          />
          <Button variant="contained" onClick={submitAnswer}>
            Submit position
          </Button>
        </>
      )}
      {phase === "result" && (
        <>
          <Alert severity={score === pieceCount ? "success" : "warning"}>
            {score === pieceCount
              ? "Perfect recall!"
              : `You placed ${score} of ${pieceCount} pieces correctly.`}
          </Alert>
          <Button variant="outlined" onClick={() => setPhase("setup")}>
            Try another position
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setAnswer({});
              setPiecePool(createPiecePool({}));
              setRemoveMode(false);
              setPhase("recall");
            }}
          >
            Try this position again
          </Button>
        </>
      )}

      <Stack spacing={2}>
        <TextField
          type="number"
          label="Number of pieces"
          size="small"
          value={pieceCount}
          disabled={phase === "preview"}
          onChange={(event) => setPieceCount(Number(event.target.value))}
          slotProps={{ htmlInput: { min: 1, max: 12 } }}
        />
        <TextField
          type="number"
          label="Preview duration (seconds)"
          size="small"
          value={duration}
          disabled={phase === "preview"}
          onChange={(event) => setDuration(Number(event.target.value))}
          slotProps={{ htmlInput: { min: 1, max: 60 } }}
        />
      </Stack>

      {(phase === "setup" || phase === "result") && (
        <Button variant="contained" onClick={startRound}>
          Show position
        </Button>
      )}
    </TrainingLayout>
  );
}
