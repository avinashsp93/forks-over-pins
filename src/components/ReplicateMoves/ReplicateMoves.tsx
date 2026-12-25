import { useRef, useState } from 'react';
import { Alert, Box, Button, Chip, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { TrainingLayout } from '../TrainingLayout';

type StartMode = 'initial' | 'middle';
type Phase = 'setup' | 'preview' | 'recall' | 'success' | 'failed';
type SequenceMove = {
  from: string;
  to: string;
  promotion?: string;
  san: string;
  moveNumber: number;
  color: 'w' | 'b';
};

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function randomMove(game: Chess) {
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;
  return moves[Math.floor(Math.random() * moves.length)];
}

function buildSequence(startMode: StartMode, moveCount: number) {
  const game = new Chess();

  if (startMode === 'middle') {
    const warmup = 8 + Math.floor(Math.random() * 17);
    for (let index = 0; index < warmup; index += 1) {
      if (game.isGameOver()) break;
      const move = randomMove(game);
      if (!move) break;
      game.move(move);
    }
  }

  const initialFen = game.fen();
  const sequence: SequenceMove[] = [];

  for (let index = 0; index < moveCount; index += 1) {
    if (game.isGameOver()) break;
    const move = randomMove(game);
    if (!move) break;
    const moveNumber = game.moveNumber();
    const color = game.turn();
    game.move(move);
    sequence.push({
      from: move.from,
      to: move.to,
      promotion: move.promotion,
      san: move.san,
      moveNumber,
      color,
    });
  }

  return { initialFen, sequence };
}

export function ReplicateMoves() {
  const [exercise, setExercise] = useState(() => buildSequence('initial', 5));
  const [phase, setPhase] = useState<Phase>('setup');
  const [startMode, setStartMode] = useState<StartMode>('initial');
  const [moveCount, setMoveCount] = useState(5);
  const [previewSpeed, setPreviewSpeed] = useState(800);
  const [boardFen, setBoardFen] = useState(exercise.initialFen);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState('Choose a position and move count to begin.');
  const replayGame = useRef(new Chess(exercise.initialFen));
  const { initialFen, sequence } = exercise;

  const playSequence = async (fen: string, moves: SequenceMove[]) => {
    setBoardFen(fen);
    replayGame.current = new Chess(fen);

    await delay(350);
    for (const [index, move] of moves.entries()) {
      setPreviewIndex(index);
      replayGame.current.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
      setBoardFen(replayGame.current.fen());
      await delay(previewSpeed);
    }

    replayGame.current = new Chess(fen);
    setBoardFen(fen);
    setPreviewIndex(-1);
    setAnswerIndex(0);
    setFeedback('Repeat the moves exactly in the same order.');
    setPhase('recall');
  };

  const startExercise = () => {
    const safeMoveCount = Math.min(20, Math.max(1, moveCount));
    const safeSpeed = Math.min(2000, Math.max(300, previewSpeed));

    setMoveCount(safeMoveCount);
    setPreviewSpeed(safeSpeed);
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback(`Watch ${sequence.length} moves carefully.`);
    setPhase('preview');
    void playSequence(initialFen, sequence);
  };

  const resetToInitial = () => {
    replayGame.current = new Chess(initialFen);
    setBoardFen(initialFen);
    setAnswerIndex(0);
    setPreviewIndex(-1);
    setFeedback('Repeat the moves exactly in the same order.');
    setPhase('recall');
  };

  const updateExercise = (mode: StartMode, count: number) => {
    const result = buildSequence(mode, Math.min(20, Math.max(1, count)));
    setExercise(result);
    setBoardFen(result.initialFen);
    replayGame.current = new Chess(result.initialFen);
  };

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
        return false;
      }

      const nextIndex = answerIndex + 1;
      setBoardFen(replayGame.current.fen());
      setAnswerIndex(nextIndex);

      if (nextIndex === sequence.length) {
        setFeedback('Perfect — you replicated every move!');
        setStreak((current) => current + 1);
        setPhase('success');
      } else {
        setFeedback(`Correct. ${nextIndex} of ${sequence.length} moves completed.`);
      }
      return true;
    } catch {
      setFeedback('Illegal move. Try again.');
      setStreak(0);
      setPhase('failed');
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
          : 'Ready';
  const feedbackSeverity = phase === 'success' ? 'success' : phase === 'failed' ? 'error' : 'info';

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
            boardOrientation: 'white',
            allowDragging: phase === 'recall',
            onPieceDrop,
            boardStyle: { boxShadow: '0 0 10px 1px #3a3a3a' },
          }}
        />
      }
    >
      <Alert severity={feedbackSeverity} role="status">{feedback}</Alert>

      {(phase === 'setup' || phase === 'preview') && (
        <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Move sequence</Typography>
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
                updateExercise(mode, moveCount);
              }}
            >
              <MenuItem value="initial">Starting position</MenuItem>
              <MenuItem value="middle">Middle-of-game position</MenuItem>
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
              updateExercise(startMode, count);
            }}
            slotProps={{ htmlInput: { min: 1, max: 20 } }}
          />

          <FormControl fullWidth size="small">
            <InputLabel id="replicate-speed-label">Animation speed</InputLabel>
            <Select
              labelId="replicate-speed-label"
              value={previewSpeed}
              label="Animation speed"
              onChange={(event) => setPreviewSpeed(Number(event.target.value))}
            >
              <MenuItem value={300}>Fast</MenuItem>
              <MenuItem value={800}>Normal</MenuItem>
              <MenuItem value={1500}>Slow</MenuItem>
            </Select>
          </FormControl>
          <Button variant="contained" onClick={startExercise}>Start</Button>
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
          <Button variant="outlined" onClick={() => setPhase('setup')}>New exercise</Button>
        </>
      )}
    </TrainingLayout>
  );
}
