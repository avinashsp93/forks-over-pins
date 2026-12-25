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
import type { ArrangeHistoryEntry, ReplicateHistoryEntry } from "./types/visionHistory";

function App() {
  const [activeView, setActiveView] = useState<'checkmates' | 'guarding' | 'arrange' | 'replicate'>('checkmates');
  const [arrangeHistory, setArrangeHistory] = useState<ArrangeHistoryEntry[]>([]);
  const [arrangeActiveHistoryId, setArrangeActiveHistoryId] = useState<string | null>(null);
  const [replicateHistory, setReplicateHistory] = useState<ReplicateHistoryEntry[]>([]);
  const [replicateActiveHistoryId, setReplicateActiveHistoryId] = useState<string | null>(null);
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
          <ArrangeWhatYouSaw
            history={arrangeHistory}
            setHistory={setArrangeHistory}
            activeHistoryId={arrangeActiveHistoryId}
            setActiveHistoryId={setArrangeActiveHistoryId}
          />
        ) : activeView === 'replicate' ? (
          <ReplicateMoves
            history={replicateHistory}
            setHistory={setReplicateHistory}
            activeHistoryId={replicateActiveHistoryId}
            setActiveHistoryId={setReplicateActiveHistoryId}
          />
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
      </Box>
    </Box>
  );
}

export default App;
