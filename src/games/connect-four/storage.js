import { COLUMNS, ROWS, createMatchId, getNextPlayer, getOutcome, getWinner } from './game.js';

export const STORAGE_KEY = 'neoncore.connect-four.v2';
export const LEGACY_STORAGE_KEY = 'neoncore.connect-four.v1';
const V1_KEYS = ['version', 'board', 'mode', 'difficulty', 'scores'];
const V2_KEYS = ['version', 'matchId', 'board', 'mode', 'difficulty', 'scores', 'lastResult'];
const SCORE_KEYS = ['red', 'yellow', 'draw'];

function isObject(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
function exactKeys(value, keys) { return isObject(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key)); }
function validScores(scores) {
  return exactKeys(scores, SCORE_KEYS) && SCORE_KEYS.every((key) => Number.isSafeInteger(scores[key]) && scores[key] >= 0);
}

export function validBoard(board) {
  if (!Array.isArray(board) || board.length !== ROWS * COLUMNS || !board.every((cell) => cell === null || cell === 'red' || cell === 'yellow')) return false;
  const reds = board.filter((cell) => cell === 'red').length;
  const yellows = board.filter((cell) => cell === 'yellow').length;
  if (!(reds === yellows || reds === yellows + 1)) return false;
  for (let column = 0; column < COLUMNS; column += 1) {
    let gap = false;
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      const cell = board[row * COLUMNS + column];
      if (cell === null) gap = true;
      else if (gap) return false;
    }
  }
  const winner = getWinner(board);
  if (winner === 'red' && reds !== yellows + 1) return false;
  if (winner === 'yellow' && reds !== yellows) return false;
  if (winner) {
    let hasLegalLastMove = false;
    for (let column = 0; column < COLUMNS; column += 1) {
      let topRow = 0;
      while (topRow < ROWS && board[topRow * COLUMNS + column] === null) topRow += 1;
      if (topRow === ROWS) continue;
      const index = topRow * COLUMNS + column;
      if (board[index] !== winner) continue;
      const previous = board.slice();
      previous[index] = null;
      if (!getWinner(previous)) { hasLegalLastMove = true; break; }
    }
    if (!hasLegalLastMove) return false;
  }
  return true;
}

function validModeAndDifficulty(value) {
  return ['local', 'computer'].includes(value.mode) && ['casual', 'standard', 'expert'].includes(value.difficulty);
}
function validComputerTurn(value) {
  return value.mode !== 'computer' || getOutcome(value.board) !== 'playing' || getNextPlayer(value.board) === 'yellow';
}

export function validateV1State(value) {
  return exactKeys(value, V1_KEYS) && value.version === 1 && validBoard(value.board) && validModeAndDifficulty(value) && validScores(value.scores) && validComputerTurn(value);
}

export function validateState(value) {
  if (!exactKeys(value, V2_KEYS) || value.version !== 2 || typeof value.matchId !== 'string' || !value.matchId.trim() || !validBoard(value.board) || !validModeAndDifficulty(value) || !validScores(value.scores) || !validComputerTurn(value)) return false;
  const outcome = getOutcome(value.board);
  if (outcome === 'playing') return value.lastResult === null;
  return exactKeys(value.lastResult, ['matchId', 'outcome']) && value.lastResult.matchId === value.matchId && value.lastResult.outcome === outcome;
}

function cloneState(value) {
  return {
    version: 2,
    matchId: value.matchId,
    board: value.board.slice(),
    mode: value.mode,
    difficulty: value.difficulty,
    scores: { ...value.scores },
    lastResult: value.lastResult ? { ...value.lastResult } : null,
  };
}
function makeId(idFactory) {
  const id = idFactory();
  if (typeof id !== 'string' || !id.trim()) throw new RangeError('Match ID must be a non-empty string.');
  return id;
}
function warningResult(state = null, available = true) { return { state, available, warning: true }; }

export function loadGameState(storage, idFactory) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return warningResult(null, false);
    const currentText = target.getItem(STORAGE_KEY);
    if (currentText !== null) {
      let current;
      try { current = JSON.parse(currentText); } catch { return warningResult(); }
      return validateState(current)
        ? { state: cloneState(current), available: true, warning: false }
        : warningResult();
    }

    const legacyText = target.getItem(LEGACY_STORAGE_KEY);
    if (legacyText === null) return { state: null, available: true, warning: false };
    let legacy;
    try { legacy = JSON.parse(legacyText); } catch { return warningResult(); }
    if (!validateV1State(legacy)) return warningResult();

    let matchId;
    try {
      matchId = makeId(idFactory || createMatchId);
    } catch { return warningResult(); }
    const outcome = getOutcome(legacy.board);
    const migrated = {
      version: 2,
      matchId,
      board: legacy.board.slice(),
      mode: legacy.mode,
      difficulty: legacy.difficulty,
      scores: { ...legacy.scores },
      lastResult: outcome === 'playing' ? null : { matchId, outcome },
    };
    if (!saveGameState(target, migrated)) return warningResult(migrated, true);
    try { target.removeItem(LEGACY_STORAGE_KEY); } catch { /* V2 is already durable and authoritative. */ }
    return { state: migrated, available: true, warning: false };
  } catch {
    return warningResult(null, false);
  }
}

export function saveGameState(storage, state) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target || !state) return false;
    const record = {
      version: 2,
      matchId: state.matchId,
      board: state.board,
      mode: state.mode,
      difficulty: state.difficulty,
      scores: state.scores,
      lastResult: state.lastResult,
    };
    if (!validateState(record)) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
