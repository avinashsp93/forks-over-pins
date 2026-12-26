import {
  CancelOutlined,
  CheckCircleOutlined,
  RadioButtonUnchecked,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { PUZZLE_SET_LABELS } from "../../types/puzzle";
import type {
  MoveStatus,
  PerformanceEntry,
  PuzzleSetKey,
} from "../../types/puzzle";

type PuzzlePanelProps = {
  orientation: "white" | "black";
  moveHistory: string[];
  status: MoveStatus;
  message: string;
  performanceEntries: PerformanceEntry[];
  activePuzzleSet: PuzzleSetKey;
  activePuzzleIndex: number;
  autoAdvance: boolean;
  shuffle: boolean;
  onNext: () => void;
  onRetry: () => void;
  onToggleAutoAdvance: () => void;
  onToggleShuffle: () => void;
  onSelectPuzzle: (set: PerformanceEntry["puzzleSet"], index: number) => void;
};

const STATUS_SEVERITY: Record<MoveStatus, "info" | "success" | "error"> = {
  idle: "info",
  correct: "success",
  solved: "success",
  incorrect: "error",
  illegal: "error",
};

function formatMoveHistory(orientation: "white" | "black", moves: string[]) {
  const lines: string[] = [];
  let moveNumber = 1;
  let index = 0;

  if (orientation === "black" && moves.length > 0) {
    lines.push(`${moveNumber}... ${moves[0]}`);
    index = 1;
    moveNumber += 1;
  }

  for (; index < moves.length; index += 2) {
    const whiteMove = moves[index];
    const blackMove = moves[index + 1];
    lines.push(
      blackMove
        ? `${moveNumber}. ${whiteMove} ${blackMove}`
        : `${moveNumber}. ${whiteMove}`,
    );
    moveNumber += 1;
  }

  return lines;
}

export function PuzzlePanel({
  orientation,
  moveHistory,
  status,
  message,
  performanceEntries,
  activePuzzleSet,
  activePuzzleIndex,
  autoAdvance,
  shuffle,
  onNext,
  onRetry,
  onToggleAutoAdvance,
  onToggleShuffle,
  onSelectPuzzle,
}: PuzzlePanelProps) {
  const formattedMoves = formatMoveHistory(orientation, moveHistory);

  return (
    <Stack spacing={2}>
      <Alert severity={STATUS_SEVERITY[status]}>{message}</Alert>

      <Box>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ fontWeight: 700 }}
        >
          Moves played
        </Typography>
        <Stack
          spacing={0.75}
          sx={{
            mt: 0.5,
            p: 1.25,
            minHeight: 56,
            maxHeight: 180,
            overflowY: "auto",
            border: 1,
            borderColor: "rgba(121, 86, 63, 0.2)",
            borderRadius: 1,
            background:
              "linear-gradient(135deg, rgba(255, 250, 244, 0.92) 0%, rgba(246, 236, 223, 0.72) 100%)",
            boxShadow: "0 4px 12px rgba(121, 86, 63, 0.08)",
          }}
        >
          {formattedMoves.length > 0 ? (
            formattedMoves.map((line, index) => (
              <Typography
                key={`${index}-${line}`}
                variant="body2"
                sx={{ fontFamily: "monospace" }}
              >
                {line}
              </Typography>
            ))
          ) : (
            <Typography variant="body2" color="text.secondary">
              No moves played yet.
            </Typography>
          )}
        </Stack>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Button variant="outlined" fullWidth onClick={onRetry}>
          Retry
        </Button>
        <Button
          variant="contained"
          fullWidth
          onClick={onNext}
          disabled={status !== "solved"}
        >
          Next puzzle
        </Button>
      </Stack>

      <Divider />

      <Box>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ fontWeight: 700 }}
        >
          Performance history
        </Typography>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
          {performanceEntries.length > 0 ? (
            performanceEntries.map((entry, index) => {
              const label =
                entry.outcome === "in_progress"
                  ? `In progress — ${PUZZLE_SET_LABELS[entry.puzzleSet]}, puzzle ${entry.puzzleIndex + 1}`
                  : `${entry.outcome === "solved" ? "Solved" : "Missed"} — ${PUZZLE_SET_LABELS[entry.puzzleSet]}, puzzle ${entry.puzzleIndex + 1}`;
              const Icon =
                entry.outcome === "solved"
                  ? CheckCircleOutlined
                  : entry.outcome === "incorrect"
                    ? CancelOutlined
                    : RadioButtonUnchecked;
              const isCurrent =
                entry.puzzleSet === activePuzzleSet &&
                entry.puzzleIndex === activePuzzleIndex;
              return (
                <Tooltip
                  title={`Return to ${label}`}
                  key={`${index}-${entry.outcome}`}
                >
                  <IconButton
                    size="small"
                    color={
                      entry.outcome === "solved"
                        ? "success"
                        : entry.outcome === "incorrect"
                          ? "error"
                          : "primary"
                    }
                    aria-label={label}
                    aria-current={isCurrent ? "true" : undefined}
                    onClick={() =>
                      onSelectPuzzle(entry.puzzleSet, entry.puzzleIndex)
                    }
                    sx={
                      isCurrent
                        ? {
                            bgcolor: "action.selected",
                            boxShadow: "0 0 0 4px rgba(91, 58, 41, 0.2)",
                            "&:hover": { bgcolor: "action.selected" },
                          }
                        : undefined
                    }
                  >
                    <Icon fontSize="small" />
                  </IconButton>
                </Tooltip>
              );
            })
          ) : (
            <Typography variant="body2" color="text.secondary">
              No attempts yet.
            </Typography>
          )}
        </Stack>
      </Box>

      <FormControlLabel
        control={
          <Checkbox checked={autoAdvance} onChange={onToggleAutoAdvance} />
        }
        label="Jump to next puzzle"
      />
      <FormControlLabel
        control={<Checkbox checked={shuffle} onChange={onToggleShuffle} />}
        label="Shuffle order"
      />
    </Stack>
  );
}
