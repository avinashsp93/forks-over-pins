import { useState } from "react";
import type { ArrangeHistoryEntry, ReplicateHistoryEntry } from "../../types/visionHistory";
import type { TrainingView } from "../../navigation/routes";
import { WhoGuardsWhom } from "./who-guards-whom/WhoGuardsWhom";
import { ArrangeWhatYouSaw } from "./arrange-what-you-saw/ArrangeWhatYouSaw";
import { ReplicateMoves } from "./replicate-moves/ReplicateMoves";

type VisionTrainingProps = {
  activeView: TrainingView;
};

export function VisionTraining({ activeView }: VisionTrainingProps) {
  const [arrangeHistory, setArrangeHistory] = useState<ArrangeHistoryEntry[]>([]);
  const [arrangeActiveHistoryId, setArrangeActiveHistoryId] = useState<string | null>(null);
  const [replicateHistory, setReplicateHistory] = useState<ReplicateHistoryEntry[]>([]);
  const [replicateActiveHistoryId, setReplicateActiveHistoryId] = useState<string | null>(null);

  if (activeView === "guarding") {
    return <WhoGuardsWhom />;
  }

  if (activeView === "arrange") {
    return (
      <ArrangeWhatYouSaw
        history={arrangeHistory}
        setHistory={setArrangeHistory}
        activeHistoryId={arrangeActiveHistoryId}
        setActiveHistoryId={setArrangeActiveHistoryId}
      />
    );
  }

  if (activeView === "replicate") {
    return (
      <ReplicateMoves
        history={replicateHistory}
        setHistory={setReplicateHistory}
        activeHistoryId={replicateActiveHistoryId}
        setActiveHistoryId={setReplicateActiveHistoryId}
      />
    );
  }

  return null;
}
