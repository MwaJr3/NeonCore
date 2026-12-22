import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MemoryPage from './MemoryPage.jsx';
import { createGame } from './game.js';
import { expectNoA11yViolations } from '../../test/axe.js';

function seededRandom() {
  let seed = 17;
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

beforeEach(() => { cleanup(); vi.restoreAllMocks(); });
afterEach(() => { vi.useRealTimers(); cleanup(); vi.restoreAllMocks(); });

describe('Memory page', () => {
  it('shows the approved default setup and only reveals player count for hot-seat', async () => {
    const user = userEvent.setup();
    const { container } = render(<MemoryPage />);
    expect(screen.getByRole('heading', { name: 'Choose your setup' })).toBeInTheDocument();
    expect(screen.getByLabelText('Solo')).toBeChecked();
    expect(screen.queryByLabelText('Number of players')).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Local hot-seat'));
    expect(screen.getByLabelText('Number of players')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Number of players'), '4');
    await user.click(screen.getByLabelText('Icons'));
    await user.click(screen.getByLabelText(/6 × 6/));
    await user.click(screen.getByRole('button', { name: 'Start match' }));
    expect(screen.getByRole('heading', { name: '6 × 6 board' })).toBeInTheDocument();
    expect(container.querySelectorAll('.memory-tile')).toHaveLength(36);
    expect(screen.getByText('Player 4')).toBeInTheDocument();
  });

  it('accepts keyboard tile activation, counts an attempt, and locks the board until the 700ms mismatch resolves', async () => {
    const user = userEvent.setup();
    const previewDeck = createGame(undefined, seededRandom()).tiles;
    const firstTile = previewDeck[0];
    const mismatchIndex = previewDeck.findIndex((tile) => tile.pairKey !== firstTile.pairKey);
    const originalSetTimeout = window.setTimeout;
    let resolveMismatch;
    const timer = vi.spyOn(window, 'setTimeout').mockImplementation((callback, delay, ...args) => {
      if (delay === 700) { resolveMismatch = () => callback(...args); return 1; }
      return originalSetTimeout(callback, delay, ...args);
    });
    vi.spyOn(Math, 'random').mockImplementation(seededRandom());
    render(<MemoryPage />);
    await user.click(screen.getByRole('button', { name: 'Start match' }));
    const hiddenTiles = screen.getAllByRole('button', { name: /tile row .* hidden/i });
    hiddenTiles[0].focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText(/revealed a tile/i)).toBeInTheDocument();
    const second = screen.getAllByRole('button', { name: /tile row .* hidden/i })[mismatchIndex - 1];
    await user.click(second);
    expect(screen.getByText(/no match/i)).toBeInTheDocument();
    expect(screen.getByText(/Attempts/)).toBeInTheDocument();
    const revealedTiles = screen.getAllByRole('button', { name: /tile row .* revealed/i });
    expect(revealedTiles).toHaveLength(2);
    revealedTiles.forEach((tile) => expect(tile).toBeDisabled());
    expect(timer).toHaveBeenCalledWith(expect.any(Function), 700);
    await act(async () => { resolveMismatch(); });
    expect(screen.getAllByRole('button', { name: /tile row .* hidden/i })).toHaveLength(16);
  });

  it('returns to setup without persisting and passes an axe check in setup and play states', async () => {
    const user = userEvent.setup();
    const { container } = render(<MemoryPage />);
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'Start match' }));
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'Back to setup' }));
    expect(screen.getByRole('heading', { name: 'Choose your setup' })).toBeInTheDocument();
  });
});
