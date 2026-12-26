import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { Chessboard } from "react-chessboard";
import { TrainingLayout } from "../TrainingLayout";

type PieceType = "queen" | "rook" | "bishop" | "knight";
type Piece = {
  id: string;
  name: string;
  symbol: string;
  type: PieceType;
  square: string;
};

const FILES = "abcdefgh";

function squareToCoords(square: string) {
  return { file: FILES.indexOf(square[0]), rank: Number(square[1]) - 1 };
}

function coordsToSquare(file: number, rank: number) {
  return `${FILES[file]}${rank + 1}`;
}

function inBounds(file: number, rank: number) {
  return file >= 0 && file < 8 && rank >= 0 && rank < 8;
}

function randomItem<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function createRandomPieces(): Piece[] {
  const squares = Array.from(
    { length: 64 },
    (_, index) => `${FILES[index % 8]}${Math.floor(index / 8) + 1}`,
  );

  for (let index = squares.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [squares[index], squares[randomIndex]] = [
      squares[randomIndex],
      squares[index],
    ];
  }

  const types: Piece[] = [
    {
      id: "queen",
      name: "Queen",
      symbol: "Q",
      type: "queen",
      square: squares[0],
    },
    { id: "rook", name: "Rook", symbol: "R", type: "rook", square: squares[1] },
    {
      id: "bishop",
      name: "Bishop",
      symbol: "B",
      type: "bishop",
      square: squares[2],
    },
    {
      id: "knight",
      name: "Knight",
      symbol: "N",
      type: "knight",
      square: squares[3],
    },
  ];

  return types;
}

function piecesToFen(pieces: Piece[]) {
  const position = new Map(pieces.map((piece) => [piece.square, piece.symbol]));
  const rows: string[] = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    let empty = 0;
    let row = "";
    for (let file = 0; file < 8; file += 1) {
      const piece = position.get(`${FILES[file]}${rank}`);
      if (piece) {
        if (empty) row += empty;
        row += piece;
        empty = 0;
      } else {
        empty += 1;
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }

  return `${rows.join("/")} w - - 0 1`;
}

function getGuardedIds(pieces: Piece[], guardId: string) {
  const guard = pieces.find((piece) => piece.id === guardId);
  if (!guard) return [];

  const occupied = new Map(pieces.map((piece) => [piece.square, piece.id]));
  const { file, rank } = squareToCoords(guard.square);
  const guarded = new Set<string>();

  const addTarget = (targetFile: number, targetRank: number) => {
    if (!inBounds(targetFile, targetRank)) return false;
    const targetId = occupied.get(coordsToSquare(targetFile, targetRank));
    if (!targetId) return true;
    if (targetId !== guardId) guarded.add(targetId);
    return false;
  };

  if (guard.type === "knight") {
    for (const [df, dr] of [
      [1, 2],
      [2, 1],
      [2, -1],
      [1, -2],
      [-1, -2],
      [-2, -1],
      [-2, 1],
      [-1, 2],
    ]) {
      addTarget(file + df, rank + dr);
    }
  }

  if (guard.type === "rook" || guard.type === "queen") {
    for (const [df, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      for (let step = 1; step < 8; step += 1) {
        if (!addTarget(file + df * step, rank + dr * step)) break;
      }
    }
  }

  if (guard.type === "bishop" || guard.type === "queen") {
    for (const [df, dr] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      for (let step = 1; step < 8; step += 1) {
        if (!addTarget(file + df * step, rank + dr * step)) break;
      }
    }
  }

  return [...guarded];
}

function makeRandomMove(pieces: Piece[]) {
  const occupied = new Set(pieces.map((piece) => piece.square));
  const moves: { piece: Piece; from: string; to: string }[] = [];

  for (const piece of pieces) {
    const { file, rank } = squareToCoords(piece.square);

    if (piece.type === "knight") {
      for (const [df, dr] of [
        [1, 2],
        [2, 1],
        [2, -1],
        [1, -2],
        [-1, -2],
        [-2, -1],
        [-2, 1],
        [-1, 2],
      ]) {
        if (inBounds(file + df, rank + dr)) {
          const to = coordsToSquare(file + df, rank + dr);
          if (!occupied.has(to)) moves.push({ piece, from: piece.square, to });
        }
      }
    } else {
      const directions: number[][] = [];
      if (piece.type === "rook" || piece.type === "queen")
        directions.push([1, 0], [-1, 0], [0, 1], [0, -1]);
      if (piece.type === "bishop" || piece.type === "queen")
        directions.push([1, 1], [1, -1], [-1, 1], [-1, -1]);

      for (const [df, dr] of directions) {
        for (let step = 1; step < 8; step += 1) {
          const targetFile = file + df * step;
          const targetRank = rank + dr * step;
          if (!inBounds(targetFile, targetRank)) break;
          const to = coordsToSquare(targetFile, targetRank);
          if (occupied.has(to)) break;
          moves.push({ piece, from: piece.square, to });
        }
      }
    }
  }

  return moves.length > 0 ? randomItem(moves) : null;
}

export function WhoGuardsWhom() {
  const [pieces, setPieces] = useState<Piece[]>(() => createRandomPieces());
  const [fixedBoardPosition, setFixedBoardPosition] = useState(() =>
    piecesToFen(pieces),
  );
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [streak, setStreak] = useState(0);
  const [lastMove, setLastMove] = useState<string | null>(null);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [showMoves, setShowMoves] = useState(true);
  const [feedback, setFeedback] = useState(
    "Identify every guard for every piece.",
  );
  const [gameOver, setGameOver] = useState(false);

  const toggleAnswer = (guardId: string, targetId: string) => {
    if (gameOver) return;
    setAnswers((current) => {
      const selected = current[guardId] ?? [];
      return {
        ...current,
        [guardId]: selected.includes(targetId)
          ? selected.filter((id) => id !== targetId)
          : [...selected, targetId],
      };
    });
  };

  const submitAnswers = () => {
    if (gameOver) return;

    let correct = true;
    for (const guard of pieces) {
      const actual = getGuardedIds(pieces, guard.id).sort().join("|");
      const selected = (answers[guard.id] ?? []).sort().join("|");
      if (actual !== selected) {
        correct = false;
        break;
      }
    }

    if (!correct) {
      setFeedback("That position changed the relationships. Round ended.");
      setGameOver(true);
      return;
    }

    const nextStreak = streak + 1;
    setStreak(nextStreak);

    const move = makeRandomMove(pieces);
    if (!move) {
      setFeedback("No legal move was available.");
      setGameOver(true);
      return;
    }

    const notation = `${move.piece.symbol}${move.to}`;
    setPieces((current) =>
      current.map((piece) =>
        piece.id === move.piece.id ? { ...piece, square: move.to } : piece,
      ),
    );
    setAnswers({});
    setLastMove(notation);
    setMoveHistory((history) => [...history, notation]);
    setFeedback(`Correct. Visualize: ${move.piece.name} ${notation}.`);
  };

  const reset = () => {
    const randomPieces = createRandomPieces();
    setPieces(randomPieces);
    setFixedBoardPosition(piecesToFen(randomPieces));
    setAnswers({});
    setStreak(0);
    setLastMove(null);
    setMoveHistory([]);
    setShowMoves(true);
    setFeedback("Identify every guard for every piece.");
    setGameOver(false);
  };

  const feedbackSeverity = gameOver
    ? "error"
    : feedback.startsWith("Correct")
      ? "success"
      : "info";

  return (
    <TrainingLayout
      title="Who’s Guarding Whom?"
      description="Identify every piece guarded by each piece, then visualize its next move."
      streak={streak}
      status={
        lastMove ? `Last move: ${lastMove}` : "Select every guarded piece"
      }
      board={
        <Chessboard
          options={{
            position: fixedBoardPosition,
            boardOrientation: "white",
            allowDragging: false,
            boardStyle: { boxShadow: "0 0 10px 1px #684832" },
          }}
        />
      }
      boardFooter={
        <Stack spacing={1}>
          <Button
            variant="outlined"
            size="small"
            aria-expanded={showMoves}
            onClick={() => setShowMoves((current) => !current)}
          >
            {showMoves ? "Hide moves" : "Show moves"}
          </Button>
          {showMoves && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ minHeight: 24 }}
            >
              {moveHistory.length > 0 ? moveHistory.join("  ") : "No moves yet"}
            </Typography>
          )}
        </Stack>
      }
    >
      <Alert severity={feedbackSeverity}>{feedback}</Alert>
      <Stack spacing={1}>
        {pieces.map((guard) => (
          <Box
            key={guard.id}
            sx={{
              p: 1.25,
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "8rem 1fr" },
              gap: 1,
              alignItems: "center",
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              {guard.name} guards
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr 1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                },
                gap: 0.25,
              }}
            >
              {pieces
                .filter((target) => target.id !== guard.id)
                .map((target) => {
                  const selected = (answers[guard.id] ?? []).includes(
                    target.id,
                  );
                  const actual = getGuardedIds(pieces, guard.id).includes(
                    target.id,
                  );
                  const correct = gameOver && selected && actual;
                  const incorrect =
                    gameOver && (selected || actual) && !correct;
                  return (
                    <FormControlLabel
                      key={target.id}
                      control={
                        <Checkbox
                          size="small"
                          checked={selected}
                          disabled={gameOver}
                          onChange={() => toggleAnswer(guard.id, target.id)}
                          color={
                            correct
                              ? "success"
                              : incorrect
                                ? "error"
                                : "primary"
                          }
                        />
                      }
                      label={target.name}
                      sx={{
                        m: 0,
                        px: 0.5,
                        borderRadius: 1,
                        bgcolor: correct
                          ? "success.light"
                          : incorrect
                            ? "error.light"
                            : "transparent",
                      }}
                    />
                  );
                })}
            </Box>
          </Box>
        ))}
      </Stack>
      <Button variant="contained" onClick={gameOver ? reset : submitAnswers}>
        {gameOver ? "Start again" : "Submit answer"}
      </Button>
    </TrainingLayout>
  );
}
