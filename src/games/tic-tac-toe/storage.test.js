import { describe, expect, it } from 'vitest';
import { createInitialBoard, createMatch, playMove } from './game.js';
import { LEGACY_STORAGE_KEY, loadGameState, saveGameState, STORAGE_KEY, validateState, validateV1State } from './storage.js';

const memoryStorage = () => ({
  data: new Map(),
  getItem(key) { return this.data.get(key) ?? null; },
  setItem(key, value) { this.data.set(key, value); },
  removeItem(key) { this.data.delete(key); },
});
const zeroScores = { X: 0, O: 0, draw: 0 };
function activeMatch() { return createMatch('local', { X: 2, O: 1, draw: 3 }, () => 'active-match'); }
function winningMatch(scores = zeroScores) {
  let match = createMatch('local', scores, () => 'terminal-match');
  for (const index of [0, 3, 1, 4, 2]) match = playMove(match, index);
  return match;
}
function legacyRecord(match) { return { version: 1, board: match.board, mode: match.mode, scores: match.scores }; }

describe('Tic Tac Toe V2 persistence', () => {
  it('round trips active and terminal records with IDs and result identity', () => {
    const storage = memoryStorage();
    const active = activeMatch();
    expect(saveGameState(storage, active)).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual({ version: 2, ...active });
    expect(loadGameState(storage)).toEqual({ state: { version: 2, ...active }, available: true, warning: false });

    const terminal = winningMatch();
    expect(terminal.lastResult).toEqual({ matchId: 'terminal-match', outcome: 'X' });
    expect(terminal.scores.X).toBe(1);
    expect(saveGameState(storage, terminal)).toBe(true);
    expect(loadGameState(storage).state).toEqual({ version: 2, ...terminal });
  });

  it('rejects malformed IDs/schemas/boards/scores and inconsistent terminal identities', () => {
    const active = { version: 2, ...activeMatch() };
    expect(validateState({ ...active, matchId: '  ' })).toBe(false);
    expect(validateState({ ...active, version: 1 })).toBe(false);
    expect(validateState({ ...active, board: [1] })).toBe(false);
    expect(validateState({ ...active, scores: { X: 0, O: -1, draw: 0 } })).toBe(false);
    expect(validateState({ ...active, lastResult: { matchId: active.matchId, outcome: 'X' } })).toBe(false);
    const terminal = { version: 2, ...winningMatch() };
    expect(validateState({ ...terminal, lastResult: null })).toBe(false);
    expect(validateState({ ...terminal, lastResult: { matchId: 'old-match', outcome: 'X' } })).toBe(false);
    expect(validateState({ ...terminal, lastResult: { matchId: terminal.matchId, outcome: 'O' } })).toBe(false);
  });

  it('migrates legal active V1 state with a fresh ID and preserves board/mode/scores', () => {
    const storage = memoryStorage();
    let active = createMatch('computer', { X: 2, O: 1, draw: 3 }, () => 'old-id');
    active = playMove(active, 0);
    const legacy = legacyRecord(active);
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const loaded = loadGameState(storage, () => 'migrated-active');
    expect(loaded).toEqual({
      state: { version: 2, matchId: 'migrated-active', board: legacy.board, mode: 'computer', scores: legacy.scores, lastResult: null },
      available: true,
      warning: false,
    });
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
  });

  it('migrates a terminal V1 result without replaying or changing its score', () => {
    const storage = memoryStorage();
    const terminal = winningMatch({ X: 9, O: 4, draw: 2 });
    const legacy = legacyRecord(terminal);
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));
    const loaded = loadGameState(storage, () => 'migrated-terminal');
    expect(loaded.state.scores).toEqual(legacy.scores);
    expect(loaded.state.lastResult).toEqual({ matchId: 'migrated-terminal', outcome: 'X' });
    expect(loadGameState(storage).state.scores).toEqual(legacy.scores);
  });

  it('retains V1 data and offers the migrated in-memory state when the V2 write fails', () => {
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

  it('warns on unsupported/corrupt V2 instead of reinterpreting V1', () => {
    const storage = memoryStorage();
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacyRecord(activeMatch())));
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 4 }));
    expect(loadGameState(storage, () => 'must-not-migrate')).toEqual({ state: null, available: true, warning: true });
    storage.setItem(STORAGE_KEY, '{broken');
    expect(loadGameState(storage)).toEqual({ state: null, available: true, warning: true });
  });

  it('warns on invalid V1 and read/write failures without throwing', () => {
    const invalid = memoryStorage();
    invalid.setItem(LEGACY_STORAGE_KEY, JSON.stringify({ ...legacyRecord(activeMatch()), board: createInitialBoard().slice(1) }));
    expect(validateV1State(JSON.parse(invalid.getItem(LEGACY_STORAGE_KEY)))).toBe(false);
    expect(loadGameState(invalid)).toEqual({ state: null, available: true, warning: true });

    const unreadable = { getItem() { throw new Error('denied'); } };
    expect(loadGameState(unreadable)).toEqual({ state: null, available: false, warning: true });
    const unwritable = { ...memoryStorage(), setItem() { throw new Error('quota'); } };
    expect(saveGameState(unwritable, activeMatch())).toBe(false);
  });
});
