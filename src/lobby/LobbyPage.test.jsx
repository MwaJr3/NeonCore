import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LobbyPage from './LobbyPage.jsx';
import { expectNoA11yViolations } from '../test/axe.js';

beforeEach(() => cleanup());

describe('NEONCORE game lobby', () => {
  it('exposes one main landmark, the NEONCORE identity, all games, and preserved account access', () => {
    const { container } = render(<LobbyPage />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: /choose your game/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'NEONCORE Arcade home' })).toHaveAttribute('href', '/');
    const destinations = [...container.querySelectorAll('.game-launcher')].map((link) => [link.textContent, link.getAttribute('href')]);
    expect(destinations.map(([, href]) => href)).toEqual(['/games/connect-four', '/games/tic-tac-toe', '/games/hangman', '/games/memory', '/games/rock-paper-scissors']);
    expect(screen.getByRole('link', { name: 'Sign up or log in' })).toHaveAttribute('href', '/access');
  });

  it('keeps anchors keyboard reachable in a logical order', async () => {
    const user = userEvent.setup();
    render(<LobbyPage />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to games' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'NEONCORE Arcade home' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Arcade' })).toHaveFocus();
  });

  it('axe: has no accessibility violations', async () => {
    const { container } = render(<LobbyPage />);
    await expectNoA11yViolations(container);
  });
});
