export type VisionHistoryOutcome = "in_progress" | "solved" | "incorrect";

export type ArrangeHistoryEntry = {
  id: string;
  outcome: VisionHistoryOutcome;
  target: Record<string, string>;
  submittedAnswer?: Record<string, string>;
  duration: number;
  pieceCount: number;
};

export type ReplicateSequenceMove = {
  from: string;
  to: string;
  promotion?: string;
  san: string;
  moveNumber: number;
  color: "w" | "b";
};

export type ReplicateHistoryEntry = {
  id: string;
  outcome: VisionHistoryOutcome;
  initialFen: string;
  sequence: ReplicateSequenceMove[];
  startMode: "opening" | "middlegame" | "endgame";
  moveCount: number;
  previewSpeed: number;
  title?: string;
};

export type VisionHistoryItem = {
  id: string;
  outcome: VisionHistoryOutcome;
  label: string;
};
