import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReplicateMoves } from './ReplicateMoves';

vi.mock('react-chessboard', () => ({ Chessboard: () => null }));

describe('ReplicateMoves', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the planned notation, highlights the move being previewed, then hides it', async () => {
    vi.useFakeTimers();
    render(<ReplicateMoves />);

    expect(screen.getByText('Streak: 0')).toBeInTheDocument();
    const notationHeading = screen.getByRole('heading', { name: 'Move sequence' });
    expect(notationHeading.parentElement?.querySelectorAll('.MuiChip-root')).toHaveLength(5);

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Animation speed' }));
    fireEvent.click(screen.getByRole('option', { name: 'Fast' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });
    expect(document.querySelector('.MuiChip-colorSecondary')).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 300);
    });
    expect(screen.queryByRole('heading', { name: 'Move sequence' })).not.toBeInTheDocument();
  });
});
