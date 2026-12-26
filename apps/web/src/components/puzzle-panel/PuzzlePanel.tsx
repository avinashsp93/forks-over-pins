import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Stack,
  Typography,
} from "@mui/material";
import { PUZZLE_SET_LABELS } from "../../types/puzzle";
import type {
  MoveStatus,
  PerformanceEntry,
  PuzzleSetKey,
} from "../../types/puzzle";
import { PerformanceHistoryList } from "../shared/PerformanceHistoryList";
import { SectionHeading } from "../shared/SectionHeading";
import "./PuzzlePanel.css";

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
  const historyItems = performanceEntries.map((entry, index) => ({
    id: `${index}-${entry.puzzleSet}-${entry.puzzleIndex}`,
    label: `${PUZZLE_SET_LABELS[entry.puzzleSet]}, puzzle ${entry.puzzleIndex + 1}`,
    tooltipLabel: entry.outcome === "in_progress"
      ? `In progress — ${PUZZLE_SET_LABELS[entry.puzzleSet]}, puzzle ${entry.puzzleIndex + 1}`
      : `${entry.outcome === "solved" ? "Solved" : "Missed"} — ${PUZZLE_SET_LABELS[entry.puzzleSet]}, puzzle ${entry.puzzleIndex + 1}`,
    outcome: entry.outcome,
    isCurrent:
      entry.puzzleSet === activePuzzleSet &&
      entry.puzzleIndex === activePuzzleIndex,
    puzzleSet: entry.puzzleSet,
    puzzleIndex: entry.puzzleIndex,
  }));

  return (
    <Stack spacing={2}>
      <Alert severity={STATUS_SEVERITY[status]}>{message}</Alert>

      <Box>
        <SectionHeading className="puzzle-panel__section-heading">
          Moves played
        </SectionHeading>
        <Stack spacing={0.75} className="puzzle-panel__moves">
          {formattedMoves.length > 0 ? (
            formattedMoves.map((line, index) => (
              <Typography
                key={`${index}-${line}`}
                variant="body2"
                className="puzzle-panel__move"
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

      <Stack className="puzzle-panel__actions">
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
        <SectionHeading className="puzzle-panel__section-heading">
          Performance history
        </SectionHeading>
        {historyItems.length > 0 ? (
          <PerformanceHistoryList
            entries={historyItems}
            tooltipAction="Return to"
            onSelect={(id) => {
              const selected = historyItems.find((entry) => entry.id === id);
              if (selected) onSelectPuzzle(selected.puzzleSet, selected.puzzleIndex);
            }}
          />
        ) : (
          <Typography variant="body2" color="text.secondary" className="puzzle-panel__history-empty">
            No attempts yet.
          </Typography>
        )}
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
