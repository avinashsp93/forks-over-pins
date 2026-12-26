import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Slider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { TrainingLayout } from "../TrainingLayout";
import { TrainingPerformanceHistory } from "../TrainingPerformanceHistory";
import type {
  ReplicateHistoryEntry,
  ReplicateSequenceMove,
} from "../../types/visionHistory";

type StartMode = "opening" | "middlegame" | "endgame";
type Phase = "setup" | "preview" | "recall" | "success" | "failed";
type SequenceMove = ReplicateSequenceMove;
type DatasetEntry = {
  fen: string;
  moves: string[];
  eco?: string;
  name?: string;
  games?: number;
};
type DatasetPayload =
  | { entries: DatasetEntry[] }
  | { middlegame: DatasetEntry[]; endgame: DatasetEntry[] };
type ExercisePlan = {
  initialFen: string;
  sequence: SequenceMove[];
  startMode: StartMode;
  moveCount: number;
  title?: string;
};

type ReplicateMovesProps = {
  history: ReplicateHistoryEntry[];
  setHistory: Dispatch<SetStateAction<ReplicateHistoryEntry[]>>;
  activeHistoryId: string | null;
  setActiveHistoryId: Dispatch<SetStateAction<string | null>>;
};

let nextReplicateHistoryId = 0;
const START_FEN = new Chess().fen();
const MIN_MOVE_COUNT = 3;
const MAX_MOVE_COUNT = 10;
const datasetRequests = new Map<string, Promise<DatasetPayload>>();

function clampMoveCount(count: number) {
  return Math.min(MAX_MOVE_COUNT, Math.max(MIN_MOVE_COUNT, count));
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isDatasetEntry(value: unknown): value is DatasetEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.fen === "string" &&
    Array.isArray(entry.moves) &&
    entry.moves.length >= 20 &&
    entry.moves.every((move) => typeof move === "string")
  );
}

function isDatasetPayload(
  value: unknown,
  fileName: string,
): value is DatasetPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Record<string, unknown>;
  return fileName === "replicate-openings.json"
    ? Array.isArray(payload.entries) &&
        payload.entries.length > 0 &&
        payload.entries.every(isDatasetEntry)
    : Array.isArray(payload.middlegame) &&
        payload.middlegame.length > 0 &&
        payload.middlegame.every(isDatasetEntry) &&
        Array.isArray(payload.endgame) &&
        payload.endgame.length > 0 &&
        payload.endgame.every(isDatasetEntry);
}

async function loadDataset(mode: StartMode): Promise<DatasetEntry[]> {
  const fileName =
    mode === "opening" ? "replicate-openings.json" : "replicate-positions.json";
  let request = datasetRequests.get(fileName);

  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}data/${fileName}`).then(
      async (response) => {
        if (!response.ok) {
          throw new Error(`Could not load ${fileName} (${response.status}).`);
        }
        const payload: unknown = await response.json();
        if (!isDatasetPayload(payload, fileName)) {
          throw new Error(
            `The ${fileName} data file is incomplete or invalid.`,
          );
        }
        return payload;
      },
    );
    datasetRequests.set(fileName, request);
  }

  try {
    const payload = await request;
    if ("entries" in payload) return payload.entries;
    return mode === "middlegame" ? payload.middlegame : payload.endgame;
  } catch (error) {
    if (datasetRequests.get(fileName) === request) {
      datasetRequests.delete(fileName);
    }
    throw error;
  }
}

async function buildExercisePlan(
  mode: StartMode,
  moveCount: number,
): Promise<ExercisePlan> {
  const records = (await loadDataset(mode)).filter((candidate) =>
    candidate.moves.slice(0, moveCount).every((move) => move.length === 4),
  );
  if (records.length === 0) {
    throw new Error(`No ${mode} lines are available for ${moveCount} moves.`);
  }
  const record = records[Math.floor(Math.random() * records.length)];
  const game = new Chess(record.fen);
  const sequence: SequenceMove[] = [];

  for (const uci of record.moves.slice(0, moveCount)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
      throw new Error(`Invalid stored move: ${uci}`);
    }
    const moveNumber = game.moveNumber();
    const color = game.turn();
    const move = game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci.length === 5 ? uci[4] : undefined,
    });
    sequence.push({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
      san: move.san,
      moveNumber,
      color,
    });
  }

  return {
    initialFen: record.fen,
    sequence,
    startMode: mode,
    moveCount,
    title: record.name
      ? `${record.eco ? `${record.eco} — ` : ""}${record.name}`
      : mode === "opening"
        ? "Opening line"
        : mode === "middlegame"
          ? "Middlegame position"
          : "Endgame position",
  };
}

export function ReplicateMoves({
  history,
  setHistory,
  activeHistoryId,
  setActiveHistoryId,
}: ReplicateMovesProps) {
  const initialHistoryEntry =
    history.find((entry) => entry.id === activeHistoryId) ?? null;
  const initialExercise: ExercisePlan = initialHistoryEntry
    ? {
        initialFen: initialHistoryEntry.initialFen,
        sequence: initialHistoryEntry.sequence,
        startMode: initialHistoryEntry.startMode,
        moveCount: initialHistoryEntry.moveCount,
        title: initialHistoryEntry.title,
      }
    : {
        initialFen: START_FEN,
        sequence: [],
        startMode: "opening",
        moveCount: 5,
      };
  const [exercise, setExercise] = useState(() => initialExercise);
  const [phase, setPhase] = useState<Phase>("setup");
  const [startMode, setStartMode] = useState<StartMode>(
    initialHistoryEntry?.startMode ?? "opening",
  );
  const [moveCount, setMoveCount] = useState(() =>
    clampMoveCount(initialHistoryEntry?.moveCount ?? 5),
  );
  const [previewSpeed, setPreviewSpeed] = useState(
    initialHistoryEntry?.previewSpeed ?? 800,
  );
  const [boardFen, setBoardFen] = useState(exercise.initialFen);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [streak, setStreak] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [feedback, setFeedback] = useState(
    "Choose a position and move count to begin.",
  );
  const [datasetLoading, setDatasetLoading] = useState(
    initialHistoryEntry === null,
  );
  const [datasetError, setDatasetError] = useState("");
  const replayGame = useRef(new Chess(exercise.initialFen));
  const sequenceRunId = useRef(0);
  const datasetRequestId = useRef(0);
  const { initialFen, sequence } = exercise;
  const settingsRef = useRef({ startMode, moveCount });
  // Read edits only when entering setup so the prepared opening stays stable.
  settingsRef.current = { startMode, moveCount };

  const playSequence = useCallback(
    async (fen: string, moves: SequenceMove[], speed = previewSpeed) => {
      const runId = ++sequenceRunId.current;
      setBoardFen(fen);
      replayGame.current = new Chess(fen);

      await delay(350);
      if (runId !== sequenceRunId.current) return;
      for (const [index, move] of moves.entries()) {
        setPreviewIndex(index);
        replayGame.current.move({
          from: move.from,
          to: move.to,
          promotion: move.promotion,
        });
        setBoardFen(replayGame.current.fen());
        await delay(speed);
        if (runId !== sequenceRunId.current) return;
      }

      replayGame.current = new Chess(fen);
      setBoardFen(fen);
      setPreviewIndex(-1);
      setAnswerIndex(0);
      setFeedback("Repeat the moves exactly in the same order.");
      setPhase("recall");
    },
    [previewSpeed],
  );

  useEffect(() => {
    if (phase !== "setup" || activeHistoryId) return;

    let cancelled = false;
    const modeToLoad = settingsRef.current.startMode;
    const moveCountToLoad = clampMoveCount(settingsRef.current.moveCount);
    setDatasetLoading(true);
    setDatasetError("");
    void buildExercisePlan(modeToLoad, moveCountToLoad)
      .then((plan) => {
        if (cancelled) return;
        setExercise(plan);
        setBoardFen(plan.initialFen);
        replayGame.current = new Chess(plan.initialFen);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDatasetError(
            error instanceof Error
              ? error.message
              : "Could not load exercise data.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDatasetLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeHistoryId, phase]);

  useEffect(
    () => () => {
      sequenceRunId.current += 1;
    },
    [],
  );

  const activateExercise = useCallback(
    (entry: ReplicateHistoryEntry) => {
      datasetRequestId.current += 1;
      setDatasetLoading(false);
      setDatasetError("");
      setExercise({
        initialFen: entry.initialFen,
        sequence: entry.sequence,
        startMode: entry.startMode,
        moveCount: entry.moveCount,
        title: entry.title,
      });
      setStartMode(entry.startMode);
      setMoveCount(clampMoveCount(entry.moveCount));
      setPreviewSpeed(entry.previewSpeed);
      setBoardFen(entry.initialFen);
      setAnswerIndex(0);
      setPreviewIndex(-1);
      setFeedback(
        `${entry.title ? `${entry.title}. ` : ""}Watch ${entry.sequence.length} moves carefully.`,
      );
      setPhase("preview");
      setHistory((entries) => {
        const index = entries.findIndex((item) => item.id === entry.id);
        const inProgress = { ...entry, outcome: "in_progress" as const };
        if (index < 0) return [...entries, inProgress];
        return entries.map((item) =>
          item.id === entry.id ? inProgress : item,
        );
      });
      setActiveHistoryId(entry.id);
      void playSequence(entry.initialFen, entry.sequence, entry.previewSpeed);
    },
    [playSequence, setActiveHistoryId, setHistory],
  );

  const startExercise = async () => {
    if (datasetLoading || sequence.length === 0) return;
    const safeMoveCount = clampMoveCount(moveCount);
    const safeSpeed = Math.min(2000, Math.max(300, previewSpeed));
    const usePreparedExercise =
      exercise.startMode === startMode &&
      exercise.moveCount === safeMoveCount;
    const requestId = ++datasetRequestId.current;
    setDatasetLoading(true);
    setDatasetError("");

    try {
      const plannedExercise = usePreparedExercise
        ? exercise
        : await buildExercisePlan(startMode, safeMoveCount);
      if (requestId !== datasetRequestId.current) return;

      const existingEntry = usePreparedExercise
        ? history.find((entry) => entry.id === activeHistoryId)
        : undefined;
      activateExercise({
        ...(existingEntry ?? {
          id: `replicate-${++nextReplicateHistoryId}`,
          outcome: "in_progress" as const,
          ...plannedExercise,
          previewSpeed: safeSpeed,
          title: plannedExercise.title,
        }),
        ...plannedExercise,
        startMode,
        moveCount: safeMoveCount,
        previewSpeed: safeSpeed,
      });
    } catch (error) {
      if (requestId === datasetRequestId.current) {
        setDatasetError(
          error instanceof Error ? error.message : "Could not load exercise data.",
        );
        setFeedback("Could not load the exercise.");
      }
    } finally {
      if (requestId === datasetRequestId.current) {
        setDatasetLoading(false);
      }
    }
  };

  const resetToInitial = () => {
    sequenceRunId.current += 1;
    replayGame.current = new Chess(initialFen);
    setBoardFen(initialFen);
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback("Repeat the moves exactly in the same order.");
    setPhase("recall");
    if (activeHistoryId) {
      setHistory((entries) =>
        entries.map((entry) =>
          entry.id === activeHistoryId
            ? { ...entry, outcome: "in_progress" }
            : entry,
        ),
      );
    }
  };

  const prepareNewExercise = () => {
    sequenceRunId.current += 1;
    datasetRequestId.current += 1;
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback("Choose a position and move count to begin.");
    setExercise({
      initialFen: START_FEN,
      sequence: [],
      startMode,
      moveCount: clampMoveCount(moveCount),
    });
    setBoardFen(START_FEN);
    replayGame.current = new Chess(START_FEN);
    setPhase("setup");
    setActiveHistoryId(null);
  };

  const startNextExercise = useCallback(async () => {
    const safeMoveCount = clampMoveCount(moveCount);
    const safeSpeed = Math.min(2000, Math.max(300, previewSpeed));
    const requestId = ++datasetRequestId.current;
    setDatasetLoading(true);
    setDatasetError("");
    try {
      const nextExercise = await buildExercisePlan(startMode, safeMoveCount);
      if (requestId !== datasetRequestId.current) return;
      activateExercise({
        id: `replicate-${++nextReplicateHistoryId}`,
        outcome: "in_progress",
        initialFen: nextExercise.initialFen,
        sequence: nextExercise.sequence,
        startMode,
        moveCount: safeMoveCount,
        previewSpeed: safeSpeed,
        title: nextExercise.title,
      });
    } catch (error) {
      if (requestId === datasetRequestId.current) {
        setDatasetError(
          error instanceof Error
            ? error.message
            : "Could not load exercise data.",
        );
        setFeedback("Could not load the next exercise.");
        setPhase("setup");
        setActiveHistoryId(null);
      }
    } finally {
      if (requestId === datasetRequestId.current) {
        setDatasetLoading(false);
      }
    }
  }, [
    activateExercise,
    moveCount,
    previewSpeed,
    setActiveHistoryId,
    startMode,
  ]);

  const replayHistoryEntry = (id: string) => {
    const entry = history.find((item) => item.id === id);
    if (entry) activateExercise(entry);
  };

  const recordOutcome = (outcome: "solved" | "incorrect") => {
    if (!activeHistoryId) return;
    setHistory((entries) =>
      entries.map((entry) =>
        entry.id === activeHistoryId ? { ...entry, outcome } : entry,
      ),
    );
  };

  const historyItems = history.map((entry, index) => ({
    id: entry.id,
    outcome: entry.outcome,
    label: `Exercise ${index + 1}`,
  }));

  useEffect(() => {
    if (!autoAdvance || (phase !== "success" && phase !== "failed")) return;
    const timer = window.setTimeout(startNextExercise, 900);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, phase, startNextExercise]);

  const onPieceDrop = ({
    piece,
    sourceSquare,
    targetSquare,
  }: {
    piece: { pieceType: string };
    sourceSquare: string;
    targetSquare: string | null;
  }) => {
    if (phase !== "recall" || !targetSquare) return false;

    const expected = sequence[answerIndex];
    if (!expected) return false;

    const promotion = piece.pieceType.endsWith("Q") ? "q" : undefined;
    const userMove = {
      from: sourceSquare,
      to: targetSquare,
      promotion,
    };

    try {
      const result = replayGame.current.move(userMove);
      if (
        !result ||
        result.from !== expected.from ||
        result.to !== expected.to ||
        result.san.replace(/[+#]$/, "") !== expected.san.replace(/[+#]$/, "")
      ) {
        replayGame.current.undo();
        setFeedback("Incorrect move. Retry from the initial position.");
        setStreak(0);
        setPhase("failed");
        recordOutcome("incorrect");
        return false;
      }

      const nextIndex = answerIndex + 1;
      setBoardFen(replayGame.current.fen());
      setAnswerIndex(nextIndex);

      if (nextIndex === sequence.length) {
        setFeedback("Perfect — you replicated every move!");
        setStreak((current) => current + 1);
        setPhase("success");
        recordOutcome("solved");
      } else {
        setFeedback(
          `Correct. ${nextIndex} of ${sequence.length} moves completed.`,
        );
      }
      return true;
    } catch {
      setFeedback("Illegal move. Try again.");
      setStreak(0);
      setPhase("failed");
      recordOutcome("incorrect");
      return false;
    }
  };

  const status =
    phase === "preview"
      ? "Watch the sequence"
      : phase === "recall"
        ? `Move ${answerIndex + 1} of ${sequence.length}`
        : phase === "success"
          ? "Exercise complete"
          : phase === "failed"
            ? "Exercise ended"
            : datasetLoading && sequence.length === 0
              ? "Loading exercises"
              : "Ready!";
  const feedbackSeverity =
    datasetError || phase === "failed"
      ? "error"
      : phase === "success"
        ? "success"
        : "info";

  const invalidatePendingStart = () => {
    datasetRequestId.current += 1;
    setDatasetLoading(false);
    setDatasetError("");
  };

  return (
    <TrainingLayout
      title="Replicate moves"
      description="Watch the moves, then repeat them in the same order."
      streak={streak}
      status={status}
      board={
        <Chessboard
          key={`${phase}-${initialFen}-${answerIndex}`}
          options={{
            position: boardFen,
            boardOrientation:
              initialFen.split(" ")[1] === "b" ? "black" : "white",
            allowDragging: phase === "recall",
            onPieceDrop,
            boardStyle: { boxShadow: "0 0 10px 1px #684832" },
          }}
        />
      }
    >
      <Alert severity={feedbackSeverity} role="status">
        {datasetError || feedback}
      </Alert>

      {(phase === "setup" || phase === "preview") && (
        <Box
          data-testid="replicate-sequence-panel"
          aria-busy={datasetLoading}
          sx={{
            boxSizing: "border-box",
            height: 150,
            p: 1,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            overflow: "hidden",
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 700,
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              height: 36,
              lineHeight: "18px",
              overflow: "hidden",
              overflowWrap: "anywhere",
            }}
          >
            {exercise.title ? `${exercise.title} — ` : ""}Move sequence
          </Typography>
          <Stack
            data-testid="replicate-move-chips"
            direction="row"
            sx={{
              flexWrap: "wrap",
              alignContent: "flex-start",
              gap: 0.5,
              mt: 0.5,
              maxHeight: 92,
              overflow: "hidden",
            }}
          >
            {sequence.map((move, index) => {
              const isPreviewingMove =
                phase === "preview" && previewIndex === index;
              return (
                <Chip
                  key={`${move.moveNumber}-${move.color}-${index}`}
                  size="small"
                  variant="filled"
                  color={isPreviewingMove ? "secondary" : "default"}
                  label={`${move.color === "w" ? `${move.moveNumber}.` : `${move.moveNumber}...`} ${move.san}`}
                  sx={{
                    minWidth: 0,
                    maxWidth: "100%",
                    height: 20,
                    justifyContent: "flex-start",
                    background: isPreviewingMove
                      ? "linear-gradient(120deg, #94603e 0%, #bd916f 100%)"
                      : move.color === "w"
                        ? "linear-gradient(135deg, #fffaf4 0%, #f6ecdf 100%)"
                        : "linear-gradient(135deg, #f2e7d9 0%, #e8d2bb 100%)",
                    color: isPreviewingMove ? "#fffaf4" : "#49372b",
                    border: "1px solid",
                    borderColor: isPreviewingMove
                      ? "rgba(111, 69, 44, 0.24)"
                      : "rgba(121, 86, 63, 0.16)",
                    boxShadow: isPreviewingMove
                      ? "0 2px 8px rgba(121, 86, 63, 0.22)"
                      : "0 1px 3px rgba(121, 86, 63, 0.08)",
                    "& .MuiChip-label": {
                      px: 0.75,
                      fontWeight: 700,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    },
                  }}
                />
              );
            })}
          </Stack>
        </Box>
      )}

      {phase === "setup" && (
        <>
          <Box
            role="group"
            aria-label="Exercise settings"
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                lg: "minmax(0, 1fr) minmax(140px, 1.25fr) minmax(0, 1fr)",
              },
              gap: 1.5,
              alignItems: "start",
            }}
          >
            <TextField
              select
              fullWidth
              size="small"
              label="Starting position"
              value={startMode}
              onChange={(event) => {
                const mode = event.target.value as StartMode;
                setStartMode(mode);
                invalidatePendingStart();
              }}
              slotProps={{
                select: {
                  renderValue: (value) =>
                    value === "opening"
                      ? "Opening"
                      : value === "middlegame"
                        ? "Midgame"
                        : "Endgame",
                },
              }}
            >
              <MenuItem value="opening">Opening position</MenuItem>
              <MenuItem value="middlegame">Middlegame position</MenuItem>
              <MenuItem value="endgame">Endgame position</MenuItem>
            </TextField>

            <Stack spacing={0.25} sx={{ minWidth: 0, mt: "-10px" }}>
              <Typography
                id="replicate-move-count-label"
                variant="caption"
                color="text.secondary"
                sx={{ fontWeight: 400, whiteSpace: "nowrap" }}
              >
                Number of moves
              </Typography>
              <Slider
                aria-labelledby="replicate-move-count-label"
                aria-valuetext={`${moveCount} moves`}
                value={moveCount}
                min={MIN_MOVE_COUNT}
                max={MAX_MOVE_COUNT}
                step={1}
                marks={[{ value: MIN_MOVE_COUNT }, { value: MAX_MOVE_COUNT }]}
                valueLabelDisplay="on"
                valueLabelFormat={(value) => String(value)}
                sx={{
                  mt: 0.75,
                  mb: 3,
                  "& .MuiSlider-valueLabel": {
                    top: "calc(100% + 4px)",
                    transform: "translateY(0) scale(0)",
                    transformOrigin: "top center",
                    background:
                      "linear-gradient(120deg, #94603e 0%, #bd916f 100%)",
                    color: "#fffaf4",
                    borderRadius: 1,
                    fontWeight: 700,
                    boxShadow: "0 2px 8px rgba(121, 86, 63, 0.2)",
                    "&:before": {
                      top: 0,
                      bottom: "auto",
                      transform: "translate(-50%, -50%) rotate(45deg)",
                      background:
                        "linear-gradient(120deg, #94603e 0%, #bd916f 100%)",
                    },
                    "&.MuiSlider-valueLabelOpen": {
                      transform: "translateY(0) scale(1)",
                    },
                  },
                }}
                onChange={(_, value) => {
                  const count = typeof value === "number" ? value : value[0];
                  setMoveCount(clampMoveCount(count));
                  invalidatePendingStart();
                }}
              />
            </Stack>

            <TextField
              select
              fullWidth
              size="small"
              label="Animation speed"
              value={previewSpeed}
              onChange={(event) => {
                setPreviewSpeed(Number(event.target.value));
              }}
            >
              <MenuItem value={300}>Fast</MenuItem>
              <MenuItem value={800}>Normal</MenuItem>
              <MenuItem value={1500}>Slow</MenuItem>
            </TextField>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Settings apply when you press Start; the current sequence stays unchanged while editing.
          </Typography>
          <Box sx={{ pt: 3 }}>
            <Button
              variant="contained"
              fullWidth
              onClick={startExercise}
              disabled={datasetLoading || sequence.length === 0}
            >
              {datasetLoading ? "Loading…" : "Start"}
            </Button>
          </Box>
        </>
      )}

      {phase === "preview" && (
        <Button variant="outlined" disabled>
          Animation playing…
        </Button>
      )}

      {phase === "recall" && (
        <>
          <Typography variant="body2" color="text.secondary">
            {answerIndex} of {sequence.length} moves completed
          </Typography>
          <Button variant="outlined" onClick={resetToInitial}>
            Reset to initial position
          </Button>
        </>
      )}

      {(phase === "failed" || phase === "success") && (
        <>
          {phase === "failed" && (
            <Alert severity="error">
              Sequence: {sequence.map((move) => move.san).join("  ")}
            </Alert>
          )}
          <Button variant="contained" onClick={resetToInitial}>
            Try again
          </Button>
          <Button variant="outlined" onClick={prepareNewExercise}>
            New exercise
          </Button>
        </>
      )}

      <FormControlLabel
        control={
          <Checkbox
            checked={autoAdvance}
            onChange={(event) => setAutoAdvance(event.target.checked)}
          />
        }
        label="Jump to next puzzle"
      />
      <TrainingPerformanceHistory
        entries={historyItems}
        activeId={activeHistoryId}
        onSelect={replayHistoryEntry}
      />
    </TrainingLayout>
  );
}
