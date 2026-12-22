import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamePage from './GamePage.jsx';
import { STORAGE_KEY } from './storage.js';
import { expectNoA11yViolations } from '../../test/axe.js';

beforeEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.spyOn(Math, 'random').mockReturnValue(0); });

async function startAnimals(user) {
  await user.click(screen.getByRole('button', { name: 'Start game' }));
  await user.click(screen.getByRole('button', { name: 'Animals' }));
}

async function solveCapybara(user) {
  for (const letter of ['C', 'A', 'P', 'Y', 'B', 'R']) await user.click(screen.getByRole('button', { name: letter, exact: true }));
}

async function loseCapybara(user) {
  for (const letter of ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']) await user.click(screen.getByRole('button', { name: letter, exact: true }));
}

describe('Hangman page', () => {
  it('shows the menu, rules, and all six category choices', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Hangman' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ready to guess?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'How to play' }));
    expect(screen.getByText(/eight chances/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Choose a category' }));
    for (const category of ['Movies', 'TV Shows', 'Countries', 'Capital Cities', 'Animals', 'Sports']) {
      expect(screen.getByRole('button', { name: category })).toBeInTheDocument();
    }
  });

  it('accepts physical and on-screen letters once, and ignores repeat/modifier input', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    await user.keyboard('a');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).guessedLetters).toEqual(['A']);
    expect(screen.getByRole('button', { name: 'A, already guessed' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'D', exact: true }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).guessedLetters).toEqual(['A', 'D']);
    const main = screen.getByRole('main');
    fireEvent.keyDown(main, { key: 'e', repeat: true });
    fireEvent.keyDown(main, { key: 'f', ctrlKey: true });
    fireEvent.keyDown(main, { key: 'g', shiftKey: true });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).guessedLetters).toEqual(['A', 'D']);
  });

  it('pauses and resumes the exact saved match, then clears on New Category', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    await user.click(screen.getByRole('button', { name: 'A', exact: true }));
    const beforePause = JSON.parse(localStorage.getItem(STORAGE_KEY));
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    expect(screen.getByRole('heading', { name: 'Game paused' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({ ...beforePause, paused: true });
    fireEvent.keyDown(screen.getByRole('main'), { key: 'D' });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({ ...beforePause, paused: true });
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toEqual({ ...beforePause, paused: false });
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    await user.click(screen.getByRole('button', { name: 'New Category' }));
    expect(screen.getByRole('heading', { name: 'Choose a category' })).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('returns to the menu on Quit Game and does not re-save the discarded record', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    await user.click(screen.getByRole('button', { name: 'A', exact: true }));
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    const stored = localStorage.getItem(STORAGE_KEY);
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    await user.click(screen.getByRole('button', { name: 'Quit Game' }));
    expect(screen.getByRole('heading', { name: 'Ready to guess?' })).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(writes).not.toHaveBeenCalled();
    expect(stored).toContain('CAPYBARA');
  });

  it('starts a fresh word in the same category after winning', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.1);
    render(<GamePage />);
    await startAnimals(user);
    await solveCapybara(user);
    expect(screen.getByRole('heading', { name: 'Word solved' })).toBeInTheDocument();
    expect(screen.getByText('You solved CAPYBARA.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(screen.getByRole('heading', { name: 'Your turn' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY))).toMatchObject({ category: 'animals', word: 'BLUE WHALE', guessedLetters: [], paused: false });
  });

  it('loses after eight distinct wrong guesses and rejects further input', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    await loseCapybara(user);
    expect(screen.getByRole('heading', { name: 'Out of guesses' })).toBeInTheDocument();
    expect(screen.getByText('The word was CAPYBARA.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).guessedLetters).toEqual(['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']);
    fireEvent.keyDown(screen.getByRole('main'), { key: 'L' });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).guessedLetters).toEqual(['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K']);
  });

  it('restores an active match after remount and an invalid save falls back to the menu', async () => {
    const user = userEvent.setup();
    const first = render(<GamePage />);
    await startAnimals(user);
    await user.click(screen.getByRole('button', { name: 'A', exact: true }));
    first.unmount();
    render(<GamePage />);
    expect(screen.getByRole('heading', { name: 'Your turn' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'A, already guessed' })).toBeDisabled();
    cleanup();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, category: 'animals', word: 'NOT A WORD', guessedLetters: [], paused: false }));
    render(<GamePage />);
    expect(screen.getByRole('heading', { name: 'Ready to guess?' })).toBeInTheDocument();
    expect(screen.getByText(/saved hangman match was invalid/i)).toBeInTheDocument();
  });

  it('keeps a legal guess and play usable after a later storage write fails', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(screen.getByRole('button', { name: 'D', exact: true }));
    expect(screen.getByRole('button', { name: 'D, already guessed' })).toBeDisabled();
    expect(screen.getByText(/progress may not survive refresh/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it('clears a stale load warning after a later successful clear', async () => {
    const user = userEvent.setup();
    const load = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    render(<GamePage />);
    expect(screen.getByText(/browser storage is unavailable/i)).toBeInTheDocument();
    load.mockRestore();
    const writes = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await startAnimals(user);
    expect(screen.getByText(/browser storage is unavailable/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    writes.mockRestore();
    await user.click(screen.getByRole('button', { name: 'New Category' }));
    expect(screen.queryByText(/browser storage is unavailable/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/could not be cleared.*may reappear after refresh/i)).not.toBeInTheDocument();
  });

  it('keeps New Category and Quit Game usable when clearing fails without re-saving on transition', async () => {
    const user = userEvent.setup();
    render(<GamePage />);
    await startAnimals(user);
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    let saved = localStorage.getItem(STORAGE_KEY);
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('denied'); });
    await user.click(screen.getByRole('button', { name: 'New Category' }));
    expect(screen.getByRole('heading', { name: 'Choose a category' })).toBeInTheDocument();
    expect(screen.getByText(/could not be cleared.*may reappear after refresh/i)).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
    expect(writes).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Animals' }));
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    saved = localStorage.getItem(STORAGE_KEY);
    writes.mockClear();
    await user.click(screen.getByRole('button', { name: 'Quit Game' }));
    expect(screen.getByRole('heading', { name: 'Ready to guess?' })).toBeInTheDocument();
    expect(screen.getByText(/could not be cleared.*may reappear after refresh/i)).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
    expect(writes).not.toHaveBeenCalled();
  });

  it('axe: has no violations in menu, category, active, paused, win, loss, and warning states', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamePage />);
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'Start game' }));
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'Animals' }));
    await user.click(screen.getByRole('button', { name: 'D', exact: true }));
    await expectNoA11yViolations(container);
    const failingWrite = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(screen.getByRole('button', { name: 'E', exact: true }));
    await expectNoA11yViolations(container);
    failingWrite.mockRestore();
    await user.click(screen.getByRole('button', { name: 'Pause game' }));
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await solveCapybara(user);
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole('button', { name: 'New Category' }));
    await user.click(screen.getByRole('button', { name: 'Animals' }));
    await loseCapybara(user);
    await expectNoA11yViolations(container);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('denied'); });
    await user.click(screen.getByRole('button', { name: 'Quit Game' }));
    await expectNoA11yViolations(container);
  });
});
