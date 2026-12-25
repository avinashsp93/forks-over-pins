import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { Alert, Box, Button, Checkbox, Chip, FormControl, FormControlLabel, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { TrainingLayout } from '../TrainingLayout';
import { TrainingPerformanceHistory } from '../TrainingPerformanceHistory';
import type { ReplicateHistoryEntry, ReplicateSequenceMove } from '../../types/visionHistory';

type StartMode = 'opening' | 'middlegame' | 'endgame';
type Phase = 'setup' | 'preview' | 'recall' | 'success' | 'failed';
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
const datasetRequests = new Map<string, Promise<DatasetPayload>>();

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isDatasetEntry(value: unknown): value is DatasetEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.fen === 'string' &&
    Array.isArray(entry.moves) &&
    entry.moves.length >= 20 &&
    entry.moves.every((move) => typeof move === 'string')
  );
}

function isDatasetPayload(value: unknown, fileName: string): value is DatasetPayload {
  if (typeof value !== 'object' || value === null) return false;
  const payload = value as Record<string, unknown>;
  return fileName === 'replicate-openings.json'
    ? Array.isArray(payload.entries) && payload.entries.length > 0 && payload.entries.every(isDatasetEntry)
    : Array.isArray(payload.middlegame) &&
        payload.middlegame.length > 0 &&
        payload.middlegame.every(isDatasetEntry) &&
        Array.isArray(payload.endgame) &&
        payload.endgame.length > 0 &&
        payload.endgame.every(isDatasetEntry);
}

async function loadDataset(mode: StartMode): Promise<DatasetEntry[]> {
  const fileName = mode === 'opening'
    ? 'replicate-openings.json'
    : 'replicate-positions.json';
  let request = datasetRequests.get(fileName);

  if (!request) {
    request = fetch(`${import.meta.env.BASE_URL}data/${fileName}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Could not load ${fileName} (${response.status}).`);
        }
        const payload: unknown = await response.json();
        if (!isDatasetPayload(payload, fileName)) {
          throw new Error(`The ${fileName} data file is incomplete or invalid.`);
        }
        return payload;
      });
    datasetRequests.set(fileName, request);
  }

  try {
    const payload = await request;
    if ('entries' in payload) return payload.entries;
    return mode === 'middlegame' ? payload.middlegame : payload.endgame;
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
    candidate.moves
      .slice(0, moveCount)
      .every((move) => move.length === 4),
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
    title: record.name
      ? `${record.eco ? `${record.eco} — ` : ''}${record.name}`
      : mode === 'opening'
        ? 'Opening line'
        : mode === 'middlegame'
          ? 'Middlegame position'
          : 'Endgame position',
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
        title: initialHistoryEntry.title,
      }
    : { initialFen: START_FEN, sequence: [] };
  const [exercise, setExercise] = useState(() =>
    initialExercise,
  );
  const [phase, setPhase] = useState<Phase>('setup');
  const [startMode, setStartMode] = useState<StartMode>(initialHistoryEntry?.startMode ?? 'opening');
  const [moveCount, setMoveCount] = useState(initialHistoryEntry?.moveCount ?? 5);
  const [previewSpeed, setPreviewSpeed] = useState(initialHistoryEntry?.previewSpeed ?? 800);
  const [boardFen, setBoardFen] = useState(exercise.initialFen);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [streak, setStreak] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [feedback, setFeedback] = useState('Choose a position and move count to begin.');
  const [datasetLoading, setDatasetLoading] = useState(initialHistoryEntry === null);
  const [datasetError, setDatasetError] = useState('');
  const replayGame = useRef(new Chess(exercise.initialFen));
  const sequenceRunId = useRef(0);
  const datasetRequestId = useRef(0);
  const { initialFen, sequence } = exercise;

  const playSequence = useCallback(async (
    fen: string,
    moves: SequenceMove[],
    speed = previewSpeed,
  ) => {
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
    setFeedback('Repeat the moves exactly in the same order.');
    setPhase('recall');
  }, [previewSpeed]);

  useEffect(() => {
    if (phase !== 'setup' || activeHistoryId) return;

    let cancelled = false;
    const moveCountToLoad = Math.min(20, Math.max(1, moveCount));
    setDatasetLoading(true);
    setDatasetError('');
    void buildExercisePlan(startMode, moveCountToLoad)
      .then((plan) => {
        if (cancelled) return;
        setExercise(plan);
        setBoardFen(plan.initialFen);
        replayGame.current = new Chess(plan.initialFen);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDatasetError(
            error instanceof Error ? error.message : 'Could not load exercise data.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDatasetLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeHistoryId, moveCount, phase, startMode]);

  useEffect(
    () => () => {
      sequenceRunId.current += 1;
    },
    [],
  );

  const activateExercise = useCallback((
    entry: ReplicateHistoryEntry,
  ) => {
    datasetRequestId.current += 1;
    setDatasetLoading(false);
    setDatasetError('');
    setExercise({
      initialFen: entry.initialFen,
      sequence: entry.sequence,
      title: entry.title,
    });
    setStartMode(entry.startMode);
    setMoveCount(entry.moveCount);
    setPreviewSpeed(entry.previewSpeed);
    setBoardFen(entry.initialFen);
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback(
      `${entry.title ? `${entry.title}. ` : ''}Watch ${entry.sequence.length} moves carefully.`,
    );
    setPhase('preview');
    setHistory((entries) => {
      const index = entries.findIndex((item) => item.id === entry.id);
      const inProgress = { ...entry, outcome: 'in_progress' as const };
      if (index < 0) return [...entries, inProgress];
      return entries.map((item) => item.id === entry.id ? inProgress : item);
    });
    setActiveHistoryId(entry.id);
    void playSequence(entry.initialFen, entry.sequence, entry.previewSpeed);
  }, [playSequence, setActiveHistoryId, setHistory]);

  const startExercise = () => {
    if (datasetLoading || sequence.length === 0) return;
    const safeMoveCount = Math.min(20, Math.max(1, moveCount));
    const safeSpeed = Math.min(2000, Math.max(300, previewSpeed));

    const existingEntry = history.find((entry) => entry.id === activeHistoryId);
    const entry = existingEntry ?? {
      id: `replicate-${++nextReplicateHistoryId}`,
      outcome: 'in_progress' as const,
      initialFen,
      sequence,
      startMode,
      moveCount: safeMoveCount,
      previewSpeed: safeSpeed,
      title: exercise.title,
    };
    activateExercise({
      ...entry,
      initialFen,
      sequence,
      startMode,
      moveCount: safeMoveCount,
      previewSpeed: safeSpeed,
      title: exercise.title,
    });
  };

  const resetToInitial = () => {
    sequenceRunId.current += 1;
    replayGame.current = new Chess(initialFen);
    setBoardFen(initialFen);
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback('Repeat the moves exactly in the same order.');
    setPhase('recall');
    if (activeHistoryId) {
      setHistory((entries) =>
        entries.map((entry) =>
          entry.id === activeHistoryId
            ? { ...entry, outcome: 'in_progress' }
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
    setFeedback('Choose a position and move count to begin.');
    setExercise({ initialFen: START_FEN, sequence: [] });
    setBoardFen(START_FEN);
    replayGame.current = new Chess(START_FEN);
    setPhase('setup');
    setActiveHistoryId(null);
  };

  const startNextExercise = useCallback(async () => {
    const safeMoveCount = Math.min(20, Math.max(1, moveCount));
    const safeSpeed = Math.min(2000, Math.max(300, previewSpeed));
    const requestId = ++datasetRequestId.current;
    setDatasetLoading(true);
    setDatasetError('');
    try {
      const nextExercise = await buildExercisePlan(startMode, safeMoveCount);
      if (requestId !== datasetRequestId.current) return;
      activateExercise({
        id: `replicate-${++nextReplicateHistoryId}`,
        outcome: 'in_progress',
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
          error instanceof Error ? error.message : 'Could not load exercise data.',
        );
        setFeedback('Could not load the next exercise.');
        setPhase('setup');
        setActiveHistoryId(null);
      }
    } finally {
      if (requestId === datasetRequestId.current) {
        setDatasetLoading(false);
      }
    }
  }, [activateExercise, moveCount, previewSpeed, setActiveHistoryId, startMode]);

  const replayHistoryEntry = (id: string) => {
    const entry = history.find((item) => item.id === id);
    if (entry) activateExercise(entry);
  };

  const recordOutcome = (outcome: 'solved' | 'incorrect') => {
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
    if (!autoAdvance || (phase !== 'success' && phase !== 'failed')) return;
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
    if (phase !== 'recall' || !targetSquare) return false;

    const expected = sequence[answerIndex];
    if (!expected) return false;

    const promotion = piece.pieceType.endsWith('Q') ? 'q' : undefined;
    const userMove = {
      from: sourceSquare,
      to: targetSquare,
      promotion,
    };

    try {
      const result = replayGame.current.move(userMove);
      if (!result || result.from !== expected.from || result.to !== expected.to || result.san.replace(/[+#]$/, '') !== expected.san.replace(/[+#]$/, '')) {
        replayGame.current.undo();
        setFeedback('Incorrect move. Retry from the initial position.');
        setStreak(0);
        setPhase('failed');
        recordOutcome('incorrect');
        return false;
      }

      const nextIndex = answerIndex + 1;
      setBoardFen(replayGame.current.fen());
      setAnswerIndex(nextIndex);

      if (nextIndex === sequence.length) {
        setFeedback('Perfect — you replicated every move!');
        setStreak((current) => current + 1);
        setPhase('success');
        recordOutcome('solved');
      } else {
        setFeedback(`Correct. ${nextIndex} of ${sequence.length} moves completed.`);
      }
      return true;
    } catch {
      setFeedback('Illegal move. Try again.');
      setStreak(0);
      setPhase('failed');
      recordOutcome('incorrect');
      return false;
    }
  };

  const status = phase === 'preview'
    ? 'Watch the sequence'
    : phase === 'recall'
      ? `Move ${answerIndex + 1} of ${sequence.length}`
      : phase === 'success'
        ? 'Exercise complete'
        : phase === 'failed'
          ? 'Exercise ended'
          : datasetLoading
            ? 'Loading exercises'
            : 'Ready';
  const feedbackSeverity = datasetError || phase === 'failed'
    ? 'error'
    : phase === 'success'
      ? 'success'
      : 'info';

  const clearPlannedExercise = () => {
    setExercise({ initialFen: START_FEN, sequence: [] });
    setBoardFen(START_FEN);
    replayGame.current = new Chess(START_FEN);
    setDatasetLoading(true);
    setDatasetError('');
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
            boardOrientation: initialFen.split(' ')[1] === 'b' ? 'black' : 'white',
            allowDragging: phase === 'recall',
            onPieceDrop,
            boardStyle: { boxShadow: '0 0 10px 1px #3a3a3a' },
          }}
        />
      }
    >
      <Alert severity={feedbackSeverity} role="status">
        {datasetError || feedback}
      </Alert>

      {(phase === 'setup' || phase === 'preview') && sequence.length > 0 && (
        <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {exercise.title ? `${exercise.title} — ` : ''}Move sequence
          </Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
            {sequence.map((move, index) => (
              <Chip
                key={`${move.moveNumber}-${move.color}-${index}`}
                size="small"
                variant={phase === 'preview' && previewIndex === index ? 'filled' : 'outlined'}
                color={phase === 'preview' && previewIndex === index ? 'secondary' : 'default'}
                label={`${move.color === 'w' ? `${move.moveNumber}.` : `${move.moveNumber}...`} ${move.san}`}
              />
            ))}
          </Stack>
        </Box>
      )}

      {phase === 'setup' && (
        <>
          <FormControl fullWidth size="small">
            <InputLabel id="replicate-start-mode-label">Starting position</InputLabel>
            <Select
              labelId="replicate-start-mode-label"
              value={startMode}
              label="Starting position"
              onChange={(event) => {
                const mode = event.target.value as StartMode;
                setStartMode(mode);
                setActiveHistoryId(null);
                clearPlannedExercise();
              }}
            >
              <MenuItem value="opening">Opening position</MenuItem>
              <MenuItem value="middlegame">Middlegame position</MenuItem>
              <MenuItem value="endgame">Endgame position</MenuItem>
            </Select>
          </FormControl>

          <TextField
            type="number"
            label="Number of moves"
            size="small"
            value={moveCount}
            onChange={(event) => {
              const count = Number(event.target.value);
              setMoveCount(count);
              setActiveHistoryId(null);
              clearPlannedExercise();
            }}
            slotProps={{ htmlInput: { min: 1, max: 20 } }}
          />

          <FormControl fullWidth size="small">
            <InputLabel id="replicate-speed-label">Animation speed</InputLabel>
            <Select
              labelId="replicate-speed-label"
              value={previewSpeed}
              label="Animation speed"
              onChange={(event) => {
                setPreviewSpeed(Number(event.target.value));
              }}
            >
              <MenuItem value={300}>Fast</MenuItem>
              <MenuItem value={800}>Normal</MenuItem>
              <MenuItem value={1500}>Slow</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            onClick={startExercise}
            disabled={datasetLoading || sequence.length === 0}
          >
            {datasetLoading ? 'Loading…' : 'Start'}
          </Button>
        </>
      )}

      {phase === 'preview' && (
        <Button variant="outlined" disabled>Animation playing…</Button>
      )}

      {phase === 'recall' && (
        <>
          <Typography variant="body2" color="text.secondary">
            {answerIndex} of {sequence.length} moves completed
          </Typography>
          <Button variant="outlined" onClick={resetToInitial}>Reset to initial position</Button>
        </>
      )}

      {(phase === 'failed' || phase === 'success') && (
        <>
          {phase === 'failed' && (
            <Alert severity="error">
              Sequence: {sequence.map((move) => move.san).join('  ')}
            </Alert>
          )}
          <Button variant="contained" onClick={resetToInitial}>Try again</Button>
          <Button variant="outlined" onClick={prepareNewExercise}>New exercise</Button>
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
