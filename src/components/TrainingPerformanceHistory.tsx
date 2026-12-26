import {
  CancelOutlined,
  CheckCircleOutlined,
  RadioButtonUnchecked,
} from "@mui/icons-material";
import {
  Box,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import type { VisionHistoryItem } from "../types/visionHistory";
import "./TrainingPerformanceHistory.css";

type TrainingPerformanceHistoryProps = {
  entries: VisionHistoryItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
};

export function TrainingPerformanceHistory({
  entries,
  activeId,
  onSelect,
}: TrainingPerformanceHistoryProps) {
  return (
    <>
      <Divider />
      <Box>
        <Typography
          variant="overline"
          color="text.secondary"
          className="performance-history__heading"
        >
          Performance history
        </Typography>
        <Stack direction="row" className="performance-history__entries">
          {entries.length > 0 ? (
            entries.map((entry) => {
              const label =
                entry.outcome === "in_progress"
                  ? `In progress — ${entry.label}`
                  : `${entry.outcome === "solved" ? "Solved" : "Missed"} — ${entry.label}`;
              const Icon =
                entry.outcome === "solved"
                  ? CheckCircleOutlined
                  : entry.outcome === "incorrect"
                    ? CancelOutlined
                    : RadioButtonUnchecked;
              const isCurrent = entry.id === activeId;

              return (
                <Tooltip title={`Replay ${entry.label}`} key={entry.id}>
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
                    onClick={() => onSelect(entry.id)}
                    className={
                      isCurrent
                        ? "performance-history__entry performance-history__entry--current"
                        : "performance-history__entry"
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
    </>
  );
}
