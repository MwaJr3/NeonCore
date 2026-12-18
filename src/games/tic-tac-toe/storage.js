import { getOutcome, getWinner } from './game.js';

export const STORAGE_KEY = 'neoncore.tic-tac-toe.v1';

function validBoard(board) {
  if (!Array.isArray(board) || board.length !== 9 || !board.every((cell) => cell === null || cell === 'X' || cell === 'O')) return false;
  const xCount = board.filter((cell) => cell === 'X').length;
  const oCount = board.filter((cell) => cell === 'O').length;
  if (xCount !== oCount && xCount !== oCount + 1) return false;

  const winner = getWinner(board);
  if (winner === 'X' && xCount !== oCount + 1) return false;
  if (winner === 'O' && xCount !== oCount) return false;
  if (winner) {
    let hasLegalLastMove = false;
    for (let index = 0; index < board.length; index++) {
      if (board[index] !== winner) continue;
      const previous = board.slice();
      previous[index] = null;
      if (!getWinner(previous)) { hasLegalLastMove = true; break; }
    }
    if (!hasLegalLastMove) return false;
  }
  return true;
}

export function validateState(value) {
  if (!value || typeof value !== 'object' || value.version !== 1 || !validBoard(value.board) || !['local', 'computer'].includes(value.mode)) return false;
  if (!value.scores || typeof value.scores !== 'object' || !['X', 'O', 'draw'].every((key) => Number.isSafeInteger(value.scores[key]) && value.scores[key] >= 0)) return false;
  if (value.mode === 'computer' && getOutcome(value.board) === 'playing') {
    const xCount = value.board.filter((cell) => cell === 'X').length;
    const oCount = value.board.filter((cell) => cell === 'O').length;
    if (xCount !== oCount) return false;
  }
  return true;
}

export function loadGameState(storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return { state: null, available: false };
    const text = target.getItem(STORAGE_KEY);
    if (!text) return { state: null, available: true };
    let value;
    try { value = JSON.parse(text); } catch { return { state: null, available: true }; }
    if (!validateState(value)) return { state: null, available: true };
    return { state: { ...value, board: value.board.slice(), scores: { ...value.scores } }, available: true };
  } catch {
    return { state: null, available: false };
  }
}

export function saveGameState(storage, state) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target || !state) return false;
    const record = { version: 1, board: state.board, mode: state.mode, scores: state.scores };
    if (!validateState(record)) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export { validBoard };
