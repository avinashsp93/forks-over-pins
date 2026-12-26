import { Header } from "./components/Header/Header";
import { PuzzleChessboard } from "./components/Chessboard/PuzzleChessboard";
import { PuzzlePanel } from "./components/PuzzlePanel/PuzzlePanel";
import { TrainingLayout } from "./components/TrainingLayout";
import { Box } from "@mui/material";
import { useAppNavigation } from "./hooks/useAppNavigation";
import { usePuzzleEngine } from "./hooks/usePuzzleEngine";
import { VisionTraining } from "./features/vision/VisionTraining";
import "./App.css";

function App() {
  const { activeView, navigateToView } = useAppNavigation();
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
    selectSet,
    goToPuzzle,
    nextPuzzle,
    retryPuzzle,
    attemptMove,
  } = usePuzzleEngine();
  let streak = 0;
  for (let index = performanceHistory.length - 1; index >= 0 && performanceHistory[index] === 'solved'; index -= 1) {
    streak += 1;
  }

  return (
    <Box className="app-shell">
      <Header
        activeSet={activeSet}
        onSelectSet={(set) => {
          selectSet(set);
          navigateToView("checkmates");
        }}
        activeView={activeView}
        onSelectView={navigateToView}
      />
      <Box component="main" className="app-main">
        <>
          {activeView === "checkmates" && (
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
          )}
          <VisionTraining activeView={activeView} />
        </>
      </Box>
    </Box>
  );
}

export default App;
