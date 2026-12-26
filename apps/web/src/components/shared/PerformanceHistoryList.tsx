import {
  CancelOutlined,
  CheckCircleOutlined,
  RadioButtonUnchecked,
} from "@mui/icons-material";
import { IconButton, Stack, Tooltip } from "@mui/material";
import "./PerformanceHistoryList.css";

type PerformanceHistoryOutcome = "in_progress" | "solved" | "incorrect";

export type PerformanceHistoryListEntry = {
  id: string;
  label: string;
  tooltipLabel?: string;
  outcome: PerformanceHistoryOutcome;
  isCurrent: boolean;
};

type PerformanceHistoryListProps = {
  entries: PerformanceHistoryListEntry[];
  tooltipAction: "Replay" | "Return to";
  onSelect: (id: string) => void;
};

export function PerformanceHistoryList({
  entries,
  tooltipAction,
  onSelect,
}: PerformanceHistoryListProps) {
  return (
    <Stack direction="row" className="performance-history-list">
      {entries.map((entry) => {
        const Icon =
          entry.outcome === "solved"
            ? CheckCircleOutlined
            : entry.outcome === "incorrect"
              ? CancelOutlined
              : RadioButtonUnchecked;

        return (
          <Tooltip
            title={`${tooltipAction} ${entry.tooltipLabel ?? entry.label}`}
            key={entry.id}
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
              aria-label={
                entry.outcome === "in_progress"
                  ? `In progress — ${entry.label}`
                  : `${entry.outcome === "solved" ? "Solved" : "Missed"} — ${entry.label}`
              }
              aria-current={entry.isCurrent ? "true" : undefined}
              onClick={() => onSelect(entry.id)}
              className={
                entry.isCurrent
                  ? "performance-history-list__entry performance-history-list__entry--current"
                  : "performance-history-list__entry"
              }
            >
              <Icon fontSize="small" />
            </IconButton>
          </Tooltip>
        );
      })}
    </Stack>
  );
}
