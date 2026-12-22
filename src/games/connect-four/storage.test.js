import { describe, expect, it } from 'vitest';
import { applyMove, createInitialBoard, dropDisc, startMatch } from './game.js';
import { LEGACY_STORAGE_KEY, loadGameState, saveGameState, STORAGE_KEY, validateState, validateV1State } from './storage.js';

const memoryStorage = () => ({
  data: new Map(),
  getItem(key) { return this.data.get(key) ?? null; },
  setItem(key, value) { this.data.set(key, value); },
  removeItem(key) { this.data.delete(key); },
});
const zeroScores = { red: 0, yellow: 0, draw: 0 };
function activeMatch() { return startMatch('local', 'standard', zeroScores, () => 'active-match'); }
function winningMatch(scores = zeroScores) {
  let match = startMatch('local', 'expert', scores, () => 'terminal-match');
  for (const column of [0, 6, 1, 6, 2, 5, 3]) match = dropDisc(match, column);
  return match;
}
function legacyRecord(match) {
  return { version: 1, board: match.board, mode: match.mode, difficulty: match.difficulty, scores: match.scores };
}

describe('Connect Four V2 persistence', () => {
  it('round trips active and terminal records with IDs and result identity', () => {
    const storage = memoryStorage();
    const active = activeMatch();
    expect(saveGameState(storage, active)).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual({ version: 2, ...active });
    expect(loadGameState(storage)).toEqual({ state: { version: 2, ...active }, available: true, warning: false });

    const terminal = winningMatch();
    expect(terminal.lastResult).toEqual({ matchId: 'terminal-match', outcome: 'red' });
    expect(terminal.scores.red).toBe(1);
    expect(saveGameState(storage, terminal)).toBe(true);
    expect(loadGameState(storage).state).toEqual({ version: 2, ...terminal });
  });

  it('rejects missing/blank IDs, unsupported schemas, invalid boards/scores, and inconsistent results', () => {
    const active = { version: 2, ...activeMatch() };
    expect(validateState({ ...active, matchId: '' })).toBe(false);
    expect(validateState({ ...active, version: 3 })).toBe(false);
    expect(validateState({ ...active, board: [1] })).toBe(false);
    expect(validateState({ ...active, scores: { red: -1, yellow: 0, draw: 0 } })).toBe(false);
    expect(validateState({ ...active, lastResult: { matchId: active.matchId, outcome: 'red' } })).toBe(false);
    const terminal = { version: 2, ...winningMatch() };
    expect(validateState({ ...terminal, lastResult: null })).toBe(false);
    expect(validateState({ ...terminal, lastResult: { matchId: 'stale', outcome: 'red' } })).toBe(false);
    expect(validateState({ ...terminal, lastResult: { matchId: terminal.matchId, outcome: 'yellow' } })).toBe(false);
  });

  it('migrates a legal active V1 record, preserving settings and scores and assigning a fresh ID', () => {
    const storage = memoryStorage();
    let active = startMatch('local', 'casual', { red: 3, yellow: 2, draw: 1 }, () => 'old-id');
    active = dropDisc(active, 3);
    const legacy = legacyRecord(active);
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const loaded = loadGameState(storage, () => 'migrated-active');
    expect(loaded).toEqual({
      state: { version: 2, matchId: 'migrated-active', board: legacy.board, mode: 'local', difficulty: 'casual', scores: legacy.scores, lastResult: null },
      available: true,
      warning: false,
    });
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('migrates a legal terminal V1 record without replaying or changing its existing score', () => {
    const storage = memoryStorage();
    const terminal = winningMatch({ red: 7, yellow: 4, draw: 2 });
    const legacy = legacyRecord(terminal);
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const loaded = loadGameState(storage, () => 'migrated-terminal');
    expect(loaded.state.scores).toEqual(legacy.scores);
    expect(loaded.state.lastResult).toEqual({ matchId: 'migrated-terminal', outcome: 'red' });
    expect(loadGameState(storage).state.scores).toEqual(legacy.scores);
  });

  it('retains valid V1 data and returns playable migrated state when the V2 migration write fails', () => {
    const storage = memoryStorage();
    const legacy = legacyRecord(activeMatch());
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    const failing = { ...storage, setItem() { throw new Error('quota'); } };
    const loaded = loadGameState(failing, () => 'migration-retry');
    expect(loaded.warning).toBe(true);
    expect(loaded.state).toMatchObject({ version: 2, matchId: 'migration-retry', board: legacy.board, scores: legacy.scores });
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(JSON.stringify(legacy));
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('warns on corrupt/unsupported V2 and does not silently fall back to V1', () => {
    const storage = memoryStorage();
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacyRecord(activeMatch())));
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 7 }));
    expect(loadGameState(storage, () => 'must-not-migrate')).toEqual({ state: null, available: true, warning: true });
    storage.setItem(STORAGE_KEY, '{broken');
    expect(loadGameState(storage)).toEqual({ state: null, available: true, warning: true });
  });

  it('warns on invalid V1, read errors, and write errors without throwing', () => {
    const invalid = memoryStorage();
    invalid.setItem(LEGACY_STORAGE_KEY, JSON.stringify({ ...legacyRecord(activeMatch()), board: [null] }));
    expect(validateV1State(JSON.parse(invalid.getItem(LEGACY_STORAGE_KEY)))).toBe(false);
    expect(loadGameState(invalid)).toEqual({ state: null, available: true, warning: true });

    const unreadable = { getItem() { throw new Error('denied'); } };
    expect(loadGameState(unreadable)).toEqual({ state: null, available: false, warning: true });
    const unwritable = { ...memoryStorage(), setItem() { throw new Error('quota'); } };
    expect(saveGameState(unwritable, activeMatch())).toBe(false);
  });

  it('keeps the V2 result durable if removal of the old V1 key fails', () => {
    const storage = memoryStorage();
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacyRecord(activeMatch())));
    const noRemove = { ...storage, removeItem() { throw new Error('denied'); } };
    const loaded = loadGameState(noRemove, () => 'durable-v2');
    expect(loaded.warning).toBe(false);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)).matchId).toBe('durable-v2');
    expect(storage.getItem(LEGACY_STORAGE_KEY)).not.toBeNull();
  });
});
