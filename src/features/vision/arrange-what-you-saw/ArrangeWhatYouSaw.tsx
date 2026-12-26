import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { CSSProperties } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Slider,
  Stack,
  Typography,
} from "@mui/material";
import {
  Chessboard,
  ChessboardProvider,
  SparePiece,
  defaultPieces,
} from "react-chessboard";
import { TrainingLayout } from "../../../components/TrainingLayout";
import { TrainingPerformanceHistory } from "../../../components/TrainingPerformanceHistory";
import type { ArrangeHistoryEntry } from "../../../types/visionHistory";
import "./ArrangeWhatYouSaw.css";

const FILES = "abcdefgh";

type Phase = "setup" | "preview" | "recall" | "result" | "history";
type Position = Record<string, string>;
type PieceToken = { id: string; piece: string };
type RevealFlight = {
  id: string;
  piece: string;
  tokenId: string;
  square: string;
  left: number;
  top: number;
  size: number;
  x: number;
  y: number;
  moving: boolean;
};

const BOARD_ANIMATION_MS = 300;
const REVEAL_FLIGHT_MS = 600;
const MIN_PIECE_COUNT = 2;
const MAX_PIECE_COUNT = 32;
const MIN_PREVIEW_DURATION = 2;
const MAX_PREVIEW_DURATION = 60;
let nextArrangeHistoryId = 0;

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

const PIECES_PER_SIDE = [
  "K",
  "Q",
  "R",
  "R",
  "B",
  "B",
  "N",
  "N",
  "P",
  "P",
  "P",
  "P",
  "P",
  "P",
  "P",
  "P",
];
const PIECE_ORDER = PIECES_PER_SIDE.flatMap((piece) => [`w${piece}`, `b${piece}`]);

function createRandomPosition(pieceCount: number) {
  const shuffledPieces = PIECE_ORDER.map(fenPieceForBoardPiece);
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

function fenPieceForBoardPiece(piece: string) {
  const fenType = piece.slice(1);
  return piece.startsWith("w") ? fenType : fenType.toLowerCase();
}

function boardPieceForFenPiece(piece: string) {
  return piece === piece.toUpperCase()
    ? `w${piece}`
    : `b${piece.toUpperCase()}`;
}

function createPiecePool(position: Position): PieceToken[] {
  const targetPieces = Object.values(position).map(boardPieceForFenPiece);
  const pieces = [...targetPieces];
  const includedCounts = new Map<string, number>();
  targetPieces.forEach((piece) => {
    includedCounts.set(piece, (includedCounts.get(piece) ?? 0) + 1);
  });
  const minimumPoolSize = Math.max(12, targetPieces.length);

  for (const piece of PIECE_ORDER) {
    if (pieces.length >= minimumPoolSize) break;
    const includedCount = includedCounts.get(piece) ?? 0;
    const inventoryCount = PIECE_ORDER.filter(
      (inventoryPiece) => inventoryPiece === piece,
    ).length;
    if (includedCount >= inventoryCount) continue;

    pieces.push(piece);
    includedCounts.set(piece, includedCount + 1);
  }

  return pieces.map((piece, index) => ({ id: `${piece}-${index}`, piece }));
}

function countMatchingSquares(target: Position, answer: Position) {
  let matches = 0;
  for (const [square, piece] of Object.entries(target)) {
    if (answer[square] === piece) matches += 1;
  }
  return matches;
}

type ArrangeWhatYouSawProps = {
  history: ArrangeHistoryEntry[];
  setHistory: Dispatch<SetStateAction<ArrangeHistoryEntry[]>>;
  activeHistoryId: string | null;
  setActiveHistoryId: Dispatch<SetStateAction<string | null>>;
};

export function ArrangeWhatYouSaw({
  history,
  setHistory,
  activeHistoryId,
  setActiveHistoryId,
}: ArrangeWhatYouSawProps) {
  const initialHistoryEntry =
    history.find((entry) => entry.id === activeHistoryId) ?? null;
  const [phase, setPhase] = useState<Phase>("setup");
  const [duration, setDuration] = useState(initialHistoryEntry?.duration ?? 5);
  const [pieceCount, setPieceCount] = useState(
    initialHistoryEntry?.pieceCount ?? 12,
  );
  const [secondsLeft, setSecondsLeft] = useState(
    initialHistoryEntry?.duration ?? 5,
  );
  const [target, setTarget] = useState<Position>(
    () => initialHistoryEntry?.target ?? createRandomPosition(12),
  );
  const [answer, setAnswer] = useState<Position>({});
  const [piecePool, setPiecePool] = useState<PieceToken[]>(() =>
    createPiecePool({}),
  );
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [isHistoryReplay, setIsHistoryReplay] = useState(false);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [revealSettled, setRevealSettled] = useState(true);
  const [revealFlights, setRevealFlights] = useState<RevealFlight[]>([]);
  const revealTimers = useRef<number[]>([]);
  const revealFrame = useRef<number | null>(null);

  const clearRevealAnimation = useCallback(() => {
    revealTimers.current.forEach((timer) => window.clearTimeout(timer));
    revealTimers.current = [];
    if (revealFrame.current !== null) {
      window.cancelAnimationFrame(revealFrame.current);
      revealFrame.current = null;
    }
    setRevealFlights([]);
    setRevealSettled(true);
  }, []);

  useEffect(
    () => () => {
      revealTimers.current.forEach((timer) => window.clearTimeout(timer));
      if (revealFrame.current !== null) {
        window.cancelAnimationFrame(revealFrame.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (phase !== "preview") return;

    if (secondsLeft <= 0) {
      setAnswer({});
      setPiecePool(createPiecePool(target));
      setPhase("recall");
      return;
    }

    const timer = window.setTimeout(
      () => setSecondsLeft((value) => value - 1),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [phase, secondsLeft, target]);

  const startRound = useCallback(() => {
    clearRevealAnimation();
    const safeDuration = Math.min(
      MAX_PREVIEW_DURATION,
      Math.max(MIN_PREVIEW_DURATION, duration),
    );
    const safePieceCount = Math.min(
      MAX_PIECE_COUNT,
      Math.max(MIN_PIECE_COUNT, pieceCount),
    );
    const entry: ArrangeHistoryEntry = {
      id: `arrange-${++nextArrangeHistoryId}`,
      outcome: "in_progress",
      target: createRandomPosition(safePieceCount),
      duration: safeDuration,
      pieceCount: safePieceCount,
    };
    setDuration(safeDuration);
    setPieceCount(safePieceCount);
    setSecondsLeft(safeDuration);
    setTarget(entry.target);
    setAnswer({});
    setPiecePool(createPiecePool(entry.target));
    setScore(0);
    setAnswerRevealed(false);
    setIsHistoryReplay(false);
    setPhase("preview");
    setHistory((entries) => [...entries, entry]);
    setActiveHistoryId(entry.id);
  }, [
    clearRevealAnimation,
    duration,
    pieceCount,
    setActiveHistoryId,
    setHistory,
  ]);

  useEffect(() => {
    if (!autoAdvance || phase !== "result" || isHistoryReplay) return;
    const timer = window.setTimeout(startRound, 900);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, answerRevealed, isHistoryReplay, phase, startRound]);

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

  const submitAnswer = () => {
    const nextScore = countMatchingSquares(target, answer);
    setScore(nextScore);
    setStreak((current) => (nextScore === pieceCount ? current + 1 : 0));
    setAnswerRevealed(false);
    setPhase("result");
    if (activeHistoryId) {
      const outcome = nextScore === pieceCount ? "solved" : "incorrect";
      setHistory((entries) =>
        entries.map((entry) =>
          entry.id === activeHistoryId
            ? { ...entry, outcome, submittedAnswer: { ...answer } }
            : entry,
        ),
      );
    }
  };

  const viewHistoryEntry = (id: string) => {
    const entry = history.find((item) => item.id === id);
    if (!entry) return;
    clearRevealAnimation();
    setTarget(entry.target);
    setDuration(entry.duration);
    setPieceCount(entry.pieceCount);
    const submittedAnswer = entry.submittedAnswer ?? {};
    setAnswer(submittedAnswer);
    setPiecePool(createPiecePool(entry.target));
    setScore(countMatchingSquares(entry.target, submittedAnswer));
    setAnswerRevealed(false);
    setIsHistoryReplay(false);
    setPhase("history");
    setActiveHistoryId(id);
  };

  const startHistoryEntry = (id: string) => {
    const entry = history.find((item) => item.id === id);
    if (!entry) return;
    clearRevealAnimation();
    setTarget(entry.target);
    setDuration(entry.duration);
    setPieceCount(entry.pieceCount);
    setSecondsLeft(entry.duration);
    setAnswer({});
    setPiecePool(createPiecePool(entry.target));
    setScore(0);
    setAnswerRevealed(false);
    setIsHistoryReplay(true);
    setPhase("preview");
    setActiveHistoryId(entry.id);
    setHistory((entries) =>
      entries.map((item) =>
        item.id === entry.id ? { ...item, outcome: "in_progress" } : item,
      ),
    );
  };

  const retryHistoryEntry = () => {
    if (activeHistoryId) startHistoryEntry(activeHistoryId);
  };

  const nextUnsolvedHistoryEntry = (() => {
    const currentIndex = history.findIndex(
      (entry) => entry.id === activeHistoryId,
    );
    if (currentIndex < 0) return undefined;
    const followingEntries = [
      ...history.slice(currentIndex + 1),
      ...history.slice(0, currentIndex),
    ];
    return followingEntries.find((entry) => entry.outcome !== "solved");
  })();

  const goToNextPosition = () => {
    if (!isHistoryReplay) {
      startRound();
      return;
    }
    if (nextUnsolvedHistoryEntry) {
      startHistoryEntry(nextUnsolvedHistoryEntry.id);
    }
  };

  const historyItems = history.map((entry, index) => ({
    id: entry.id,
    outcome: entry.outcome,
    label: `Exercise ${index + 1}`,
  }));
  const selectedHistoryEntry = history.find(
    (entry) => entry.id === activeHistoryId,
  );

  const revealAnswer = () => {
    clearRevealAnimation();
    const answerPieceCounts = new Map<string, number>();
    Object.values(answer).forEach((piece) => {
      answerPieceCounts.set(piece, (answerPieceCounts.get(piece) ?? 0) + 1);
    });
    const missingPieces = Object.entries(target).filter(([, piece]) => {
      const count = answerPieceCounts.get(piece) ?? 0;
      if (count === 0) return true;
      answerPieceCounts.set(piece, count - 1);
      return false;
    });
    const usedTokenIds = new Set<string>();
    const flights = missingPieces.flatMap(([square, piece]) => {
      const boardPiece = boardPieceForFenPiece(piece);
      const source = Array.from(
        document.querySelectorAll<HTMLElement>(
        `[data-piece-id="${boardPiece}"]`,
        ),
      ).find((element) => {
        const tokenId = element.dataset.pieceTokenId;
        return tokenId !== undefined && !usedTokenIds.has(tokenId);
      });
      const destination = document.querySelector<HTMLElement>(
        `[data-square="${square}"]`,
      );
      const tokenId = source?.dataset.pieceTokenId;
      if (!source || !destination || !tokenId) return [];
      usedTokenIds.add(tokenId);

      const sourceRect = source.getBoundingClientRect();
      const destinationRect = destination.getBoundingClientRect();
      return [
        {
          id: `${boardPiece}-${square}`,
          piece: boardPiece,
          tokenId,
          square,
          left: sourceRect.left,
          top: sourceRect.top,
          size: sourceRect.width,
          x:
            destinationRect.left +
            destinationRect.width / 2 -
            (sourceRect.left + sourceRect.width / 2),
          y:
            destinationRect.top +
            destinationRect.height / 2 -
            (sourceRect.top + sourceRect.height / 2),
          moving: false,
        },
      ];
    });

    setAnswer(target);
    setAnswerRevealed(true);
    setRevealSettled(flights.length === 0);
    setRevealFlights(flights);
    if (flights.length > 0) {
      revealFrame.current = window.requestAnimationFrame(() => {
        setRevealFlights((current) =>
          current.map((flight) => ({ ...flight, moving: true })),
        );
        revealFrame.current = null;
      });
      revealTimers.current = [
        window.setTimeout(() => setRevealSettled(true), BOARD_ANIMATION_MS),
        window.setTimeout(() => setRevealFlights([]), REVEAL_FLIGHT_MS + 50),
      ];
    }
  };

  const boardDisplayPosition =
    answerRevealed && !revealSettled
      ? Object.fromEntries(
          Object.entries(answer).filter(
            ([square]) =>
              !revealFlights.some((flight) => flight.square === square),
          ),
        )
      : answer;
  const boardPosition =
    phase === "preview"
      ? positionToFen(target)
      : positionToFen(boardDisplayPosition);

  const whitePool = piecePool.filter(({ piece }) => piece.startsWith("w"));
  const blackPool = piecePool.filter(({ piece }) => piece.startsWith("b"));
  const hasLargeTrays = Math.max(whitePool.length, blackPool.length) > 6;

  const status =
    phase === "preview"
      ? `Memorize — ${secondsLeft}s`
      : phase === "recall"
        ? "Arrange the pieces"
        : phase === "result"
          ? "Round complete"
          : phase === "history"
            ? "Previous attempt"
            : "Ready";
  const resultSquareStyles: Record<string, CSSProperties> =
    phase === "result" || phase === "history"
      ? Object.fromEntries(
          Object.entries(answer).map(([square, piece]) => [
            square,
            {
              backgroundColor: target[square] === piece ? "#dcefe0" : "#f8dfdc",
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
            animationDurationInMs: BOARD_ANIMATION_MS,
            squareStyles: resultSquareStyles,
            onPieceDrop,
            boardStyle: { boxShadow: "0 0 10px 1px #684832" },
          }}
        >
          <Box
            className={[
              "arrange-training__board-layout",
              "arrange-training__board-layout--with-trays",
              hasLargeTrays
                ? "arrange-training__board-layout--with-large-trays"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <Box className="arrange-training__tray arrange-training__tray--black">
              <Box className="arrange-training__tray-pieces">
                {blackPool.map((token) => (
                  <Box
                    className={`arrange-training__spare-piece${
                      revealFlights.some(
                        (flight) => flight.tokenId === token.id,
                      )
                        ? " arrange-training__spare-piece--hidden"
                        : ""
                    }`}
                    key={token.id}
                    data-piece-id={token.piece}
                    data-piece-token-id={token.id}
                  >
                    <SparePiece pieceType={token.piece} />
                  </Box>
                ))}
              </Box>
              <Typography
                className="arrange-training__tray-label"
                variant="caption"
              >
                Black pieces
              </Typography>
            </Box>

            <Box className="arrange-training__board">
              <Chessboard key={phase} />
            </Box>

            <Box className="arrange-training__tray arrange-training__tray--white">
              <Typography
                className="arrange-training__tray-label"
                variant="caption"
              >
                White pieces
              </Typography>
              <Box className="arrange-training__tray-pieces">
                {whitePool.map((token) => (
                  <Box
                    className={`arrange-training__spare-piece${
                      revealFlights.some(
                        (flight) => flight.tokenId === token.id,
                      )
                        ? " arrange-training__spare-piece--hidden"
                        : ""
                    }`}
                    key={token.id}
                    data-piece-id={token.piece}
                    data-piece-token-id={token.id}
                  >
                    <SparePiece pieceType={token.piece} />
                  </Box>
                ))}
              </Box>
            </Box>
            {revealFlights.map((flight) => {
              const FlightPiece = defaultPieces[flight.piece];
              return (
                <Box
                  aria-hidden="true"
                  className="arrange-training__flight-piece"
                  data-testid="reveal-flight"
                  key={flight.id}
                  sx={{
                    left: flight.left,
                    top: flight.top,
                    width: flight.size,
                    height: flight.size,
                    transform: flight.moving
                      ? `translate(${flight.x}px, ${flight.y}px)`
                      : "translate(0, 0)",
                  }}
                >
                  <FlightPiece square={flight.square} />
                </Box>
              );
            })}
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
          <Button variant="contained" onClick={submitAnswer}>
            Submit position
          </Button>
        </>
      )}
      {phase === "result" && (
        <>
          <Alert severity={score === pieceCount ? "success" : "error"}>
            {score === pieceCount
              ? "Perfect recall!"
              : `You placed ${score} of ${pieceCount} pieces correctly.`}
          </Alert>
          {score !== pieceCount && !answerRevealed && (
            <Button variant="outlined" onClick={revealAnswer}>
              Reveal answer
            </Button>
          )}
          {score !== pieceCount && (
            <Button
              variant="outlined"
              onClick={() => {
                clearRevealAnimation();
                setActiveHistoryId(null);
                setPhase("setup");
              }}
            >
              Try another position
            </Button>
          )}
          {score !== pieceCount && (
            <Button
              variant="text"
              onClick={() => {
                clearRevealAnimation();
                setAnswer({});
                setPiecePool(createPiecePool({}));
                setAnswerRevealed(false);
                if (activeHistoryId) {
                  setHistory((entries) =>
                    entries.map((entry) =>
                      entry.id === activeHistoryId
                        ? { ...entry, outcome: "in_progress" }
                        : entry,
                    ),
                  );
                }
                setPhase("recall");
              }}
            >
              Try this position again
            </Button>
          )}
        </>
      )}
      {phase === "history" && (
        <>
          <Alert severity="info">
            {selectedHistoryEntry?.submittedAnswer !== undefined
              ? `Submitted position — ${score} of ${pieceCount} pieces correctly placed.`
              : "No submitted position is available for this exercise."}
          </Alert>
          <Button variant="contained" onClick={retryHistoryEntry}>
            Try this again
          </Button>
        </>
      )}
      {phase === "result" &&
        score === pieceCount &&
        isHistoryReplay &&
        !nextUnsolvedHistoryEntry && (
          <Alert severity="info">No unsolved positions remain in your history.</Alert>
        )}

      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography
            id="arrange-piece-count-label"
            variant="caption"
            color="text.secondary"
          >
            Number of pieces
          </Typography>
          <Slider
            aria-labelledby="arrange-piece-count-label"
            aria-valuetext={`${pieceCount} pieces`}
            value={pieceCount}
            min={MIN_PIECE_COUNT}
            max={MAX_PIECE_COUNT}
            step={1}
            marks={[
              { value: MIN_PIECE_COUNT },
              { value: MAX_PIECE_COUNT },
            ]}
            valueLabelDisplay="on"
            disabled={phase === "preview"}
            onChange={(_, value) => {
              setPieceCount(typeof value === "number" ? value : value[0]);
            }}
          />
        </Stack>
        <Stack spacing={0.25}>
          <Typography
            id="arrange-preview-duration-label"
            variant="caption"
            color="text.secondary"
          >
            Preview duration (seconds)
          </Typography>
          <Slider
            aria-labelledby="arrange-preview-duration-label"
            aria-valuetext={`${duration} seconds`}
            value={duration}
            min={MIN_PREVIEW_DURATION}
            max={MAX_PREVIEW_DURATION}
            step={1}
            marks={[
              { value: MIN_PREVIEW_DURATION },
              { value: MAX_PREVIEW_DURATION },
            ]}
            valueLabelDisplay="on"
            disabled={phase === "preview"}
            onChange={(_, value) => {
              setDuration(typeof value === "number" ? value : value[0]);
            }}
          />
        </Stack>
      </Stack>

      <FormControlLabel
        control={
          <Checkbox
            checked={autoAdvance}
            onChange={(event) => setAutoAdvance(event.target.checked)}
          />
        }
        label="Jump to next puzzle"
      />

      {phase === "setup" && (
        <Button variant="contained" onClick={startRound}>
          Start game
        </Button>
      )}
      {phase === "result" &&
        score === pieceCount &&
        (!isHistoryReplay || nextUnsolvedHistoryEntry) && (
        <Button variant="contained" onClick={goToNextPosition}>
          Next position
        </Button>
        )}

      <TrainingPerformanceHistory
        entries={historyItems}
        activeId={activeHistoryId}
        onSelect={viewHistoryEntry}
      />
    </TrainingLayout>
  );
}
