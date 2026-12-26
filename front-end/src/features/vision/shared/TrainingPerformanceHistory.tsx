import { Box, Divider, Typography } from "@mui/material";
import type { VisionHistoryItem } from "../../../types/visionHistory";
import { PerformanceHistoryList } from "../../../components/shared/PerformanceHistoryList";
import { SectionHeading } from "../../../components/shared/SectionHeading";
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
  const historyItems = entries.map((entry) => ({
    ...entry,
    isCurrent: entry.id === activeId,
  }));

  return (
    <>
      <Divider />
      <Box>
        <SectionHeading className="performance-history__heading">
          Performance history
        </SectionHeading>
        {historyItems.length > 0 ? (
          <PerformanceHistoryList
            entries={historyItems}
            tooltipAction="Replay"
            onSelect={onSelect}
          />
        ) : (
          <Typography variant="body2" color="text.secondary" className="performance-history__empty">
            No attempts yet.
          </Typography>
        )}
      </Box>
    </>
  );
}
