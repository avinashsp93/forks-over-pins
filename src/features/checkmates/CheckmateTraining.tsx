import { PuzzleChessboard } from "../../components/chessboard/PuzzleChessboard";
import { PuzzlePanel } from "../../components/puzzle-panel/PuzzlePanel";
import { TrainingLayout } from "../../components/shared/TrainingLayout";
import type { TrainingView } from "../../navigation/routes";
import type { usePuzzleEngine } from "../../hooks/usePuzzleEngine";

type CheckmateTrainingProps = {
  activeView: TrainingView;
  engine: ReturnType<typeof usePuzzleEngine>;
};

export function CheckmateTraining({
  activeView,
  engine,
}: CheckmateTrainingProps) {
  const {
    activeSet,
    puzzle,
    puzzleIndex,
    puzzleCount,
    fen,
    orientation,
    moveHistory,
    boardKey,
    status,
    message,
    performanceHistory,
    performanceEntries,
    autoAdvance,
    toggleAutoAdvance,
    shuffle,
    toggleShuffle,
    goToPuzzle,
    nextPuzzle,
    retryPuzzle,
    attemptMove,
  } = engine;

  if (activeView !== "checkmates") {
    return null;
  }

  let streak = 0;
  for (
    let index = performanceHistory.length - 1;
    index >= 0 && performanceHistory[index] === "solved";
    index -= 1
  ) {
    streak += 1;
  }

  return (
    <TrainingLayout
      title="Checkmate training"
      description={puzzle.description}
      streak={streak}
      status={`Puzzle ${puzzleIndex + 1} / ${puzzleCount}`}
      board={
        <PuzzleChessboard
          fen={fen}
          status={status}
          orientation={orientation}
          puzzleKey={boardKey}
          onMove={attemptMove}
        />
      }
    >
      <PuzzlePanel
        orientation={orientation}
        moveHistory={moveHistory}
        status={status}
        message={message}
        performanceEntries={performanceEntries}
        activePuzzleSet={activeSet}
        activePuzzleIndex={puzzleIndex}
        autoAdvance={autoAdvance}
        onNext={nextPuzzle}
        onRetry={retryPuzzle}
        onToggleAutoAdvance={toggleAutoAdvance}
        shuffle={shuffle}
        onToggleShuffle={toggleShuffle}
        onSelectPuzzle={goToPuzzle}
      />
    </TrainingLayout>
  );
}
