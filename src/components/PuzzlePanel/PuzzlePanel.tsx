import { Alert, Box, Button, Checkbox, Chip, Divider, FormControlLabel, Stack, Typography } from '@mui/material';
import type { MoveStatus, PerformanceOutcome } from '../../types/puzzle';

type PuzzlePanelProps = {
  orientation: 'white' | 'black';
  moveHistory: string[];
  status: MoveStatus;
  message: string;
  performanceHistory: PerformanceOutcome[];
  autoAdvance: boolean;
  shuffle: boolean;
  onNext: () => void;
  onRetry: () => void;
  onToggleAutoAdvance: () => void;
  onToggleShuffle: () => void;
};

const STATUS_SEVERITY: Record<MoveStatus, 'info' | 'success' | 'error'> = {
  idle: 'info',
  correct: 'success',
  solved: 'success',
  incorrect: 'error',
  illegal: 'error',
};

function formatMoveHistory(orientation: 'white' | 'black', moves: string[]) {
  const lines: string[] = [];
  let moveNumber = 1;
  let index = 0;

  if (orientation === 'black' && moves.length > 0) {
    lines.push(`${moveNumber}... ${moves[0]}`);
    index = 1;
    moveNumber += 1;
  }

  for (; index < moves.length; index += 2) {
    const whiteMove = moves[index];
    const blackMove = moves[index + 1];
    lines.push(blackMove ? `${moveNumber}. ${whiteMove} ${blackMove}` : `${moveNumber}. ${whiteMove}`);
    moveNumber += 1;
  }

  return lines;
}

export function PuzzlePanel({
  orientation,
  moveHistory,
  status,
  message,
  performanceHistory,
  autoAdvance,
  shuffle,
  onNext,
  onRetry,
  onToggleAutoAdvance,
  onToggleShuffle,
}: PuzzlePanelProps) {
  const formattedMoves = formatMoveHistory(orientation, moveHistory);

  return (
    <Stack spacing={2}>
      <Alert severity={STATUS_SEVERITY[status]}>{message}</Alert>

      <Box>
        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700 }}>Moves played</Typography>
        <Stack
          spacing={0.75}
          sx={{
            mt: 0.5,
            p: 1.25,
            minHeight: 56,
            maxHeight: 180,
            overflowY: 'auto',
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            bgcolor: 'action.hover',
          }}
        >
          {formattedMoves.length > 0
            ? formattedMoves.map((line, index) => (
              <Typography key={`${index}-${line}`} variant="body2" sx={{ fontFamily: 'monospace' }}>
                {line}
              </Typography>
            ))
            : <Typography variant="body2" color="text.secondary">No moves played yet.</Typography>}
        </Stack>
      </Box>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <Button variant="outlined" fullWidth onClick={onRetry}>Retry</Button>
        <Button variant="contained" fullWidth onClick={onNext} disabled={status !== 'solved'}>Next puzzle</Button>
      </Stack>

      <Divider />

      <Box>
        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700 }}>Performance history</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>
          {performanceHistory.length > 0
            ? performanceHistory.map((outcome, index) => (
              <Chip
                key={`${index}-${outcome}`}
                size="small"
                color={outcome === 'solved' ? 'success' : 'error'}
                label={outcome === 'solved' ? 'Solved' : 'Missed'}
              />
            ))
            : <Typography variant="body2" color="text.secondary">No attempts yet.</Typography>}
        </Stack>
      </Box>

      <FormControlLabel
        control={<Checkbox checked={autoAdvance} onChange={onToggleAutoAdvance} />}
        label="Jump to next puzzle"
      />
      <FormControlLabel
        control={<Checkbox checked={shuffle} onChange={onToggleShuffle} />}
        label="Shuffle order"
      />
    </Stack>
  );
}
