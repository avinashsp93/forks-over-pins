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
          sx={{ fontWeight: 700 }}
        >
          Performance history
        </Typography>
        <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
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
                    sx={
                      isCurrent
                        ? {
                            bgcolor: "action.selected",
                            boxShadow: "0 0 0 4px rgba(44, 62, 80, 0.18)",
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
    </>
  );
}
