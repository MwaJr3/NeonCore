export const ROWS = 6;
export const COLUMNS = 7;
export const PLAYERS = Object.freeze(['red', 'yellow']);
const CENTER_ORDER = [3, 2, 4, 1, 5, 0, 6];
const DEPTH = { casual: 2, standard: 4, expert: 6 };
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

export function createInitialBoard() { return Array(ROWS * COLUMNS).fill(null); }
export function getNextPlayer(board) {
  const red = board.filter((cell) => cell === 'red').length;
  const yellow = board.filter((cell) => cell === 'yellow').length;
  return red === yellow ? 'red' : 'yellow';
}
export function legalColumns(board) { return CENTER_ORDER.filter((column) => board[column] == null); }

function placeDisc(board, column, player) {
  if (!Array.isArray(board) || board.length !== ROWS * COLUMNS || getOutcome(board) !== 'playing' || !Number.isInteger(column) || column < 0 || column >= COLUMNS || !PLAYERS.includes(player) || board[column] != null) return board;
  const next = board.slice();
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    const index = row * COLUMNS + column;
    if (next[index] == null) { next[index] = player; return next; }
  }
  return board;
}
export function applyMove(board, column, player) {
  if (player !== getNextPlayer(board)) return board;
  return placeDisc(board, column, player);
}

export function getWinner(board) {
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let row = 0; row < ROWS; row += 1) for (let col = 0; col < COLUMNS; col += 1) {
    const player = board[row * COLUMNS + col];
    if (!player) continue;
    for (const [dr, dc] of directions) {
      const endRow = row + dr * 3; const endCol = col + dc * 3;
      if (endRow < 0 || endRow >= ROWS || endCol < 0 || endCol >= COLUMNS) continue;
      if ([1, 2, 3].every((step) => board[(row + dr * step) * COLUMNS + col + dc * step] === player)) return player;
    }
  }
  return null;
}
export function isDraw(board) { return !getWinner(board) && board.every(Boolean); }
export function getOutcome(board) { return getWinner(board) ?? (isDraw(board) ? 'draw' : 'playing'); }

function winsIfPlayed(board, column, player) { const moved = placeDisc(board, column, player); return moved !== board && getWinner(moved) === player; }
function evaluate(board, player) {
  const opponent = player === 'red' ? 'yellow' : 'red';
  let score = 0;
  for (let row = 0; row < ROWS; row += 1) if (board[row * COLUMNS + 3] === player) score += 4;
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let row = 0; row < ROWS; row += 1) for (let col = 0; col < COLUMNS; col += 1) for (const [dr, dc] of directions) {
    const er = row + dr * 3; const ec = col + dc * 3;
    if (er < 0 || er >= ROWS || ec < 0 || ec >= COLUMNS) continue;
    const line = [0,1,2,3].map((step) => board[(row + dr * step) * COLUMNS + col + dc * step]);
    const own = line.filter((cell) => cell === player).length; const opp = line.filter((cell) => cell === opponent).length;
    if (!opp) score += [0, 1, 8, 40, 100000][own];
    else if (!own) score -= [0, 2, 14, 65, 100000][opp];
  }
  return score;
}

function minimax(board, depth, alpha, beta, maximizing, aiPlayer) {
  const winner = getWinner(board);
  if (winner === aiPlayer) return 100000 + depth;
  if (winner) return -100000 - depth;
  if (isDraw(board)) return 0;
  if (depth === 0) return evaluate(board, aiPlayer);
  const moves = legalColumns(board);
  if (maximizing) {
    let best = -Infinity;
    for (const col of moves) { best = Math.max(best, minimax(applyMove(board, col, aiPlayer), depth - 1, alpha, beta, false, aiPlayer)); alpha = Math.max(alpha, best); if (beta <= alpha) break; }
    return best;
  }
  const other = aiPlayer === 'red' ? 'yellow' : 'red'; let best = Infinity;
  for (const col of moves) { best = Math.min(best, minimax(applyMove(board, col, other), depth - 1, alpha, beta, true, aiPlayer)); beta = Math.min(beta, best); if (beta <= alpha) break; }
  return best;
}

export function chooseComputerMove(board, player = 'red', difficulty = 'standard') {
  if (!PLAYERS.includes(player) || !DEPTH[difficulty]) return -1;
  const moves = legalColumns(board);
  if (!moves.length) return -1;
  for (const col of moves) if (winsIfPlayed(board, col, player)) return col;
  const opponent = player === 'red' ? 'yellow' : 'red';
  for (const col of moves) if (winsIfPlayed(board, col, opponent)) return col;
  const depth = DEPTH[difficulty]; let best = -Infinity; let choice = moves[0];
  for (const col of moves) {
    const score = minimax(applyMove(board, col, player), depth - 1, -Infinity, Infinity, false, player);
    if (score > best) { best = score; choice = col; }
  }
  return choice;
}

function scored(scores, outcome) {
  if (outcome === 'playing') return { ...scores };
  const key = outcome === 'red' ? 'red' : outcome === 'yellow' ? 'yellow' : 'draw';
  return { ...scores, [key]: scores[key] + 1 };
}
export function applyCompletedResult(match, result) {
  const outcome = match ? getOutcome(match.board) : 'playing';
  if (!match || !result || !match.matchId || result.matchId !== match.matchId || match.lastResult || outcome === 'playing' || result.outcome !== outcome) return match;
  return { ...match, lastResult: { matchId: match.matchId, outcome }, scores: scored(match.scores, outcome) };
}
function recordMove(match, board) {
  const next = { ...match, board, scores: { ...match.scores } };
  const outcome = getOutcome(board);
  return outcome === 'playing' ? next : applyCompletedResult(next, { matchId: match.matchId, outcome });
}
export function startMatch(mode = 'local', difficulty = 'standard', scores = { red: 0, yellow: 0, draw: 0 }, idFactory = createMatchId) {
  const safeMode = mode === 'computer' ? 'computer' : 'local';
  const safeDifficulty = DEPTH[difficulty] ? difficulty : 'standard';
  const match = { matchId: nextMatchId(idFactory), board: createInitialBoard(), mode: safeMode, difficulty: safeDifficulty, scores: { red: scores.red ?? 0, yellow: scores.yellow ?? 0, draw: scores.draw ?? 0 }, lastResult: null };
  if (safeMode !== 'computer') return match;
  const column = chooseComputerMove(match.board, 'red', safeDifficulty);
  return recordMove(match, applyMove(match.board, column, 'red'));
}
export function dropDisc(match, column) {
  if (getOutcome(match.board) !== 'playing') return match;
  const player = getNextPlayer(match.board);
  if (match.mode === 'computer' && player !== 'yellow') return match;
  const moved = applyMove(match.board, column, player);
  if (moved === match.board) return match;
  let next = recordMove(match, moved);
  if (match.mode === 'computer' && getOutcome(next.board) === 'playing') {
    const reply = chooseComputerMove(next.board, 'red', match.difficulty);
    next = recordMove(next, applyMove(next.board, reply, 'red'));
  }
  return next;
}
