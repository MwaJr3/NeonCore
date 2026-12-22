import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamePage from './GamePage.jsx';
import { STORAGE_KEY } from './storage.js';
import { expectNoA11yViolations } from '../../test/axe.js';

beforeEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

describe('Rock, Paper, Scissors page', () => {
  it('plays one standard round and saves result and cumulative score together', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<GamePage />);
    expect(screen.getByRole('heading', { name: 'Rock, Paper, Scissors' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose Rock' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Choose Rock' }));
    expect(screen.getByRole('status')).toHaveTextContent(/you win/i);
    expect(screen.getByText('1', { selector: '.rps-scoreboard strong' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ version: 1, variant: 'standard', scores: { playerWins: 1 }, lastRound: { playerChoice: 'rock', computerChoice: 'scissors', outcome: 'win' } });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).not.toHaveProperty('activeMatchId');
  });

  it('switches to RPSLS without losing totals, clears the prior result, and can reset scores', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<GamePage />);
    await user.click(screen.getByRole('button', { name: 'Choose Rock' }));
    await user.selectOptions(screen.getByLabelText('Ruleset'), 'rpsls');
    expect(screen.getByRole('button', { name: 'Choose Lizard' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Last round result' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ variant: 'rpsls', scores: { playerWins: 1 }, lastRound: null });
    await user.click(screen.getByRole('button', { name: 'Reset scores' }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({ version: 1, variant: 'rpsls', scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null });
  });

  it('starts a visible next-round state without erasing the persisted completed result', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<GamePage />);
    await user.click(screen.getByRole('button', { name: 'Choose Rock' }));
    await user.click(screen.getByRole('button', { name: 'Play another round' }));
    expect(screen.queryByRole('region', { name: 'Last round result' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/ready for another round/i);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ lastRound: { outcome: 'win' }, scores: { playerWins: 1 } });
  });

  it('keeps the round playable after a failed save and clears the warning after a successful write', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(screen.getByRole('button', { name: 'Choose Paper' }));
    expect(screen.getByText(/latest score may not survive refresh/i)).toBeInTheDocument();
    expect(screen.getByText(/computer chose/i)).toBeInTheDocument();
    write.mockRestore();
    await user.click(screen.getByRole('button', { name: 'Choose Rock' }));
    expect(screen.queryByText(/latest score may not survive refresh/i)).not.toBeInTheDocument();
  });

  it('supports accessible rules and passes axe in setup and after a round', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamePage />);
    await expectNoA11yViolations(container);
    await user.click(screen.getByText('Rules'));
    expect(screen.getByText(/rock crushes scissors/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Choose Rock' }));
    await expectNoA11yViolations(container);
  });
});
