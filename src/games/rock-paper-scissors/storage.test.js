import { describe, expect, it, vi } from 'vitest';
import { createInitialState, playRound } from './game.js';
import { loadGameRecord, saveGameRecord, STORAGE_KEY, validateRecord } from './storage.js';

const memoryStorage = () => ({ data: new Map(), getItem(key) { return this.data.get(key) ?? null; }, setItem(key, value) { this.data.set(key, value); }, removeItem(key) { this.data.delete(key); } });
const initial = { version: 1, variant: 'standard', scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null };

describe('RPS persistence', () => {
  it('defaults cleanly and round trips the exact completed-round schema', () => {
    const storage = memoryStorage();
    expect(loadGameRecord(storage)).toEqual({ record: initial, available: true, warning: false });
    const state = playRound(createInitialState(initial), 'rock', { rng: () => 0.99, idFactory: () => 'saved-round' });
    const spy = vi.spyOn(storage, 'setItem');
    expect(saveGameRecord(storage, state)).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify({ version: 1, variant: 'standard', scores: { playerWins: 1, computerWins: 0, draws: 0 }, lastRound: { matchId: 'saved-round', playerChoice: 'rock', computerChoice: 'scissors', outcome: 'win' } }));
    const loaded = loadGameRecord(storage);
    expect(loaded.warning).toBe(false);
    expect(loaded.record).toEqual(JSON.parse(storage.getItem(STORAGE_KEY)));
    const restored = createInitialState(loaded.record);
    expect(restored.activeMatchId).toBeNull();
  });

  it('rejects unsupported versions, malformed counters, illegal choices and impossible outcomes', () => {
    expect(validateRecord({ ...initial, version: 2 })).toBe(false);
    expect(validateRecord({ ...initial, scores: { playerWins: -1, computerWins: 0, draws: 0 } })).toBe(false);
    expect(validateRecord({ ...initial, scores: { ...initial.scores, draws: 0.5 } })).toBe(false);
    expect(validateRecord({ ...initial, lastRound: { matchId: 'x', playerChoice: 'lizard', computerChoice: 'rock', outcome: 'loss' } })).toBe(false);
    expect(validateRecord({ ...initial, lastRound: { matchId: 'x', playerChoice: 'rock', computerChoice: 'paper', outcome: 'win' } })).toBe(false);
    expect(validateRecord({ ...initial, lastRound: { matchId: ' ', playerChoice: 'rock', computerChoice: 'rock', outcome: 'draw' } })).toBe(false);
  });

  it('recovers from corrupt storage and warns on read or write failure without throwing', () => {
    const corrupt = memoryStorage(); corrupt.setItem(STORAGE_KEY, '{broken');
    expect(loadGameRecord(corrupt)).toMatchObject({ record: initial, warning: true, available: true });
    const unreadable = { getItem() { throw new Error('denied'); } };
    expect(loadGameRecord(unreadable)).toMatchObject({ record: initial, warning: true, available: false });
    const unwritable = { ...memoryStorage(), setItem() { throw new Error('quota'); } };
    expect(saveGameRecord(unwritable, createInitialState(initial))).toBe(false);
  });
});
