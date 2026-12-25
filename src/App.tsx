import { Header } from "./components/Header/Header";
import { PuzzleChessboard } from "./components/Chessboard/PuzzleChessboard";
import { PuzzlePanel } from "./components/PuzzlePanel/PuzzlePanel";
import { TrainingLayout } from "./components/TrainingLayout";
import { Box } from "@mui/material";
import { useState } from "react";
import { usePuzzleEngine } from "./hooks/usePuzzleEngine";
import { WhoGuardsWhom } from "./components/WhoGuardsWhom/WhoGuardsWhom";
import { ArrangeWhatYouSaw } from "./components/ArrangeWhatYouSaw/ArrangeWhatYouSaw";
import { ReplicateMoves } from "./components/ReplicateMoves/ReplicateMoves";

function App() {
  const [activeView, setActiveView] = useState<'checkmates' | 'guarding' | 'arrange' | 'replicate'>('checkmates');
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
    autoAdvance,
    toggleAutoAdvance,
    shuffle,
    toggleShuffle,
    selectSet,
    nextPuzzle,
    retryPuzzle,
    attemptMove,
  } = usePuzzleEngine();
  let streak = 0;
  for (let index = performanceHistory.length - 1; index >= 0 && performanceHistory[index] === 'solved'; index -= 1) {
    streak += 1;
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100svh' }}>
      <Header
        activeSet={activeSet}
        onSelectSet={(set) => {
          selectSet(set);
          setActiveView('checkmates');
        }}
        activeView={activeView}
        onSelectView={setActiveView}
      />
      <Box component="main" sx={{ flex: 1, p: { xs: 2, sm: 3, md: 4 }, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        {activeView === 'guarding' ? (
          <WhoGuardsWhom />
        ) : activeView === 'arrange' ? (
          <ArrangeWhatYouSaw />
        ) : activeView === 'replicate' ? (
          <ReplicateMoves />
        ) : (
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
              performanceHistory={performanceHistory}
              autoAdvance={autoAdvance}
              onNext={nextPuzzle}
              onRetry={retryPuzzle}
              onToggleAutoAdvance={toggleAutoAdvance}
              shuffle={shuffle}
              onToggleShuffle={toggleShuffle}
            />
          </TrainingLayout>
        )}
      </Box>
    </Box>
  );
}

export default App;
