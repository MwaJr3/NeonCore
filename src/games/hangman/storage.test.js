import { describe, expect, it } from 'vitest';
import { loadGameState, saveGameState, clearGameState, STORAGE_KEY, validateState } from './storage.js';

const memoryStorage = () => ({
  data: new Map(),
  getItem(key) { return this.data.get(key) ?? null; },
  setItem(key, value) { this.data.set(key, value); },
  removeItem(key) { this.data.delete(key); },
});
const base = { version: 1, category: 'animals', word: 'CAPYBARA', guessedLetters: [], paused: false };
const winning = { ...base, guessedLetters: ['C', 'A', 'P', 'Y', 'B', 'R'] };
const losing = { ...base, guessedLetters: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'] };

function seed(storage, value) {
  storage.setItem(STORAGE_KEY, JSON.stringify(value));
}

describe('Hangman persistence', () => {
  it('round trips active, paused, won, and lost matches with only the approved fields', () => {
    const storage = memoryStorage();
    const records = [base, { ...base, guessedLetters: ['D'], paused: true }, winning, losing];
    for (const record of records) {
      expect(saveGameState(storage, record)).toBe(true);
      const persisted = JSON.parse(storage.getItem(STORAGE_KEY));
      expect(persisted).toEqual(record);
      expect(Object.keys(persisted).sort()).toEqual(['category', 'guessedLetters', 'paused', 'version', 'word']);
      expect(loadGameState(storage)).toEqual({ state: record, available: true, notice: '' });
    }
  });

  it('rejects invalid schemas, categories, words, membership, and guessed-letter sets', () => {
    expect(validateState({ ...base, version: 2 })).toBe(false);
    expect(validateState({ ...base, category: 'unknown' })).toBe(false);
    expect(validateState({ ...base, word: 'ZEBRA' })).toBe(false);
    expect(validateState({ ...base, word: 'CAPYBARA', category: 'movies' })).toBe(false);
    expect(validateState({ ...base, guessedLetters: ['a'] })).toBe(false);
    expect(validateState({ ...base, guessedLetters: ['1'] })).toBe(false);
    expect(validateState({ ...base, guessedLetters: ['A', 'A'] })).toBe(false);
    expect(validateState({ ...base, guessedLetters: ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'] })).toBe(false);
    expect(validateState({ ...base, extra: 'result' })).toBe(false);
  });

  it('rejects simultaneous derived win/loss and paused terminal records', () => {
    const both = { ...base, guessedLetters: [...winning.guessedLetters, 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'] };
    expect(validateState(both)).toBe(false);
    expect(validateState({ ...winning, paused: true })).toBe(false);
    expect(validateState({ ...losing, paused: true })).toBe(false);
    expect(validateState({ ...winning, paused: false })).toBe(true);
    expect(validateState({ ...losing, paused: false })).toBe(true);
  });

  it('recovers from malformed JSON and invalid saved records with a notice', () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, '{broken');
    expect(loadGameState(storage)).toMatchObject({ state: null, available: true, notice: expect.stringMatching(/could not be read/i) });
    seed(storage, { ...base, category: 'unknown' });
    expect(loadGameState(storage)).toMatchObject({ state: null, available: true, notice: expect.stringMatching(/invalid/i) });
  });

  it('reports read/write failures without throwing', () => {
    const unreadable = { getItem() { throw new Error('denied'); } };
    expect(loadGameState(unreadable)).toMatchObject({ state: null, available: false, notice: expect.stringMatching(/unavailable/i) });
    const unwritable = { ...memoryStorage(), setItem() { throw new Error('quota'); } };
    expect(saveGameState(unwritable, base)).toBe(false);
    expect(saveGameState(memoryStorage(), { ...base, guessedLetters: ['a'] })).toBe(false);
  });

  it('clears the saved match and reports a removeItem failure without changing the stored record', () => {
    const storage = memoryStorage();
    seed(storage, base);
    expect(clearGameState(storage)).toBe(true);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    const failing = memoryStorage();
    seed(failing, base);
    failing.removeItem = () => { throw new Error('denied'); };
    expect(clearGameState(failing)).toBe(false);
    expect(JSON.parse(failing.getItem(STORAGE_KEY))).toEqual(base);
  });
});
