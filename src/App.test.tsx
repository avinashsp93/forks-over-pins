import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the app title and the initial puzzle description', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Forks Over Pins' })).toBeInTheDocument();
    expect(screen.getByText(/White to move\. Mate in 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Puzzle 1 \/ \d+/i)).toBeInTheDocument();
  });

  it('renders the puzzle-set selector tabs', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Checkmates in/i }));
    expect(screen.getByRole('menuitem', { name: 'Mate in 1' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Mate in 2' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Mate in 3' })).toBeInTheDocument();
  });

  it('navigates to Arrange what you saw', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Vision Training/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Arrange what you saw' }));
    expect(screen.getByRole('heading', { name: 'Arrange what you saw' })).toBeInTheDocument();
    expect(screen.getByText('Streak: 0')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: /Number of pieces/i })).toHaveValue(12);
    expect(screen.getByText('Black pieces')).toBeInTheDocument();
    expect(screen.getByText('White pieces')).toBeInTheDocument();
    expect(document.querySelector('.arrange-training__board-layout')).toHaveClass(
      'arrange-training__board-layout--with-trays',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show position' }));
    expect(screen.getByText('Black pieces')).toBeInTheDocument();
    expect(screen.getByText('White pieces')).toBeInTheDocument();
    expect(document.querySelector('.arrange-training__board-layout')).toHaveClass(
      'arrange-training__board-layout--with-trays',
    );
  });

  it('navigates to Replicate moves', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Vision Training/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Replicate moves' }));
    expect(screen.getByRole('heading', { name: 'Replicate moves' })).toBeInTheDocument();
  });
});
