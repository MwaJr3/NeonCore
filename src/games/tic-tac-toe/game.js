export const BOARD_SIZE = 9;
export const MODES = ['local', 'computer'];
export const SCORE_KEYS = ['X', 'O', 'draw'];
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const SEARCH_ORDER = [4,0,2,6,8,1,3,5,7];
const EMPTY_SCORES = Object.freeze({ X: 0, O: 0, draw: 0 });
const issuedMatchIds = new Set();
let duplicateMatchIdSuffix = 0;

export function createMatchId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `match-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
function nextMatchId(idFactory) {
  const requestedId = idFactory();
  if (typeof requestedId !== 'string' || !requestedId.trim()) throw new RangeError('Match ID must be a non-empty string.');
  let id = requestedId;
  while (issuedMatchIds.has(id)) id = `${requestedId}#${++duplicateMatchIdSuffix}`;
  issuedMatchIds.add(id);
  return id;
}

export function createInitialBoard() { return Array(BOARD_SIZE).fill(null); }

export function getWinner(board) {
  if (!Array.isArray(board) || board.length !== BOARD_SIZE) return null;
  for (const [a,b,c] of WIN_LINES) if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  return null;
}

export function getOutcome(board) {
  if (!Array.isArray(board) || board.length !== BOARD_SIZE) return 'playing';
  const winner = getWinner(board);
  if (winner) return winner;
  return board.every((cell) => cell === 'X' || cell === 'O') ? 'draw' : 'playing';
}

export function getNextPlayer(board) {
  const xCount = board.filter((cell) => cell === 'X').length;
  const oCount = board.filter((cell) => cell === 'O').length;
  return xCount <= oCount ? 'X' : 'O';
}

function isBoardShapeValid(board) {
  return Array.isArray(board) && board.length === BOARD_SIZE && board.every((cell) => cell === null || cell === 'X' || cell === 'O');
}

function isLegalBoard(board) {
  if (!isBoardShapeValid(board)) return false;
  const xCount = board.filter((cell) => cell === 'X').length;
  const oCount = board.filter((cell) => cell === 'O').length;
  if (xCount !== oCount && xCount !== oCount + 1) return false;
  const winners = new Set(WIN_LINES.map(([a,b,c]) => board[a] && board[a] === board[b] && board[a] === board[c] ? board[a] : null).filter(Boolean));
  if (winners.size > 1) return false;
  const winner = winners.values().next().value;
  if (winner === 'X' && xCount !== oCount + 1) return false;
  if (winner === 'O' && xCount !== oCount) return false;
  if (winner) {
    let hasLegalLastMove = false;
    for (let index = 0; index < board.length; index++) {
      if (board[index] !== winner) continue;
      const previous = board.slice();
      previous[index] = null;
      if (!WIN_LINES.some(([a,b,c]) => previous[a] && previous[a] === previous[b] && previous[a] === previous[c])) { hasLegalLastMove = true; break; }
    }
    if (!hasLegalLastMove) return false;
  }
  return true;
}

function normalizeScores(scores) {
  if (!scores || typeof scores !== 'object' || SCORE_KEYS.some((key) => !Number.isSafeInteger(scores[key]) || scores[key] < 0)) return { ...EMPTY_SCORES };
  return { X: scores.X, O: scores.O, draw: scores.draw };
}

export function createMatch(mode = 'local', scores = EMPTY_SCORES, idFactory = createMatchId) {
  if (!MODES.includes(mode)) throw new RangeError('Unknown Tic Tac Toe mode.');
  return { matchId: nextMatchId(idFactory), board: createInitialBoard(), mode, scores: normalizeScores(scores), lastResult: null };
}

function putMark(board, index, mark) {
  if (getOutcome(board) !== 'playing' || !Number.isInteger(index) || index < 0 || index >= BOARD_SIZE || board[index] !== null) return board;
  const next = board.slice();
  next[index] = mark;
  return next;
}

function minimax(board, player, depth, cache) {
  const outcome = getOutcome(board);
  if (outcome === 'O') return 10 - depth;
  if (outcome === 'X') return depth - 10;
  if (outcome === 'draw') return 0;

  const key = `${board.map((cell) => cell ?? '_').join('')}:${player}:${depth}`;
  if (cache.has(key)) return cache.get(key);
  const maximize = player === 'O';
  let best = maximize ? -Infinity : Infinity;
  for (const index of SEARCH_ORDER) {
    if (board[index] !== null) continue;
    const next = putMark(board, index, player);
    const score = minimax(next, maximize ? 'X' : 'O', depth + 1, cache);
    best = maximize ? Math.max(best, score) : Math.min(best, score);
  }
  cache.set(key, best);
  return best;
}

export function chooseComputerMove(board) {
  if (!isLegalBoard(board) || getOutcome(board) !== 'playing' || getNextPlayer(board) !== 'O') return -1;
  const cache = new Map();
  let bestIndex = -1;
  let bestScore = -Infinity;
  for (const index of SEARCH_ORDER) {
    if (board[index] !== null) continue;
    const score = minimax(putMark(board, index, 'O'), 'X', 1, cache);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  return bestIndex;
}

function awardOutcome(scores, outcome) {
  if (outcome === 'X' || outcome === 'O') scores[outcome] += 1;
  else if (outcome === 'draw') scores.draw += 1;
}

export function applyCompletedResult(match, result) {
  const outcome = match ? getOutcome(match.board) : 'playing';
  if (!match || !result || !match.matchId || result.matchId !== match.matchId || match.lastResult || outcome === 'playing' || result.outcome !== outcome) return match;
  const scores = normalizeScores(match.scores);
  awardOutcome(scores, outcome);
  return { ...match, scores, lastResult: { matchId: match.matchId, outcome } };
}

export function playMove(match, index) {
  if (!match || !isLegalBoard(match.board) || !MODES.includes(match.mode) || getOutcome(match.board) !== 'playing') return match;
  const expectedMark = getNextPlayer(match.board);
  if (match.mode === 'computer' && expectedMark !== 'X') return match;
  const boardAfterHuman = putMark(match.board, index, expectedMark);
  if (boardAfterHuman === match.board) return match;

  let board = boardAfterHuman;
  let outcome = getOutcome(board);
  if (match.mode === 'computer' && outcome === 'playing') {
    const computerIndex = chooseComputerMove(board);
    if (computerIndex < 0) return match;
    board = putMark(board, computerIndex, 'O');
    outcome = getOutcome(board);
  }
  const next = { ...match, board, scores: normalizeScores(match.scores), lastResult: null };
  return outcome === 'playing' ? next : applyCompletedResult(next, { matchId: match.matchId, outcome });
}
