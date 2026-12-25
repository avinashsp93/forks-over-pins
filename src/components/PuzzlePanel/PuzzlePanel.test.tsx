import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PuzzlePanel } from './PuzzlePanel';

describe('PuzzlePanel performance history', () => {
  it('uses result icons that navigate to the recorded puzzle', () => {
    const onSelectPuzzle = vi.fn();
    render(
      <PuzzlePanel
        orientation="white"
        moveHistory={[]}
        status="idle"
        message="Your move."
        performanceEntries={[
          { outcome: 'solved', puzzleSet: 'mate_in_1', puzzleIndex: 0 },
          { outcome: 'in_progress', puzzleSet: 'mate_in_1', puzzleIndex: 1 },
          { outcome: 'incorrect', puzzleSet: 'mate_in_2', puzzleIndex: 2 },
        ]}
        activePuzzleSet="mate_in_1"
        activePuzzleIndex={1}
        autoAdvance={false}
        shuffle={false}
        onNext={vi.fn()}
        onRetry={vi.fn()}
        onToggleAutoAdvance={vi.fn()}
        onToggleShuffle={vi.fn()}
        onSelectPuzzle={onSelectPuzzle}
      />,
    );

    const currentPuzzleIcon = screen.getByRole('button', {
      name: 'In progress — Mate in 1, puzzle 2',
    });
    expect(currentPuzzleIcon).toHaveAttribute('aria-current', 'true');
    expect(screen.getAllByRole('button', { name: /puzzle \d/ })).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Solved — Mate in 1, puzzle 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Missed — Mate in 2, puzzle 3' }));

    expect(onSelectPuzzle).toHaveBeenNthCalledWith(1, 'mate_in_1', 0);
    expect(onSelectPuzzle).toHaveBeenNthCalledWith(2, 'mate_in_2', 2);
  });
});
