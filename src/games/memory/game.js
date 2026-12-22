export const DEFAULT_CONFIG = Object.freeze({ mode: 'solo', playerCount: 2, theme: 'numbers', boardSize: 4 });
export const ICON_FACES = Object.freeze(['◆', '●', '▲', '■', '✦', '⬟', '◉', '✚', '◇', '△', '▣', '✧', '⬢', '⊙', '✶', '⬡', '✹', '○']);

export function validateConfig(config) {
  return Boolean(config && typeof config === 'object' &&
    ['solo', 'hot-seat'].includes(config.mode) &&
    [2, 3, 4].includes(config.playerCount) &&
    ['numbers', 'icons'].includes(config.theme) &&
    [4, 6].includes(config.boardSize));
}

export function normalizeConfig(config = DEFAULT_CONFIG) {
  const value = {
    mode: config.mode ?? DEFAULT_CONFIG.mode,
    playerCount: config.playerCount ?? DEFAULT_CONFIG.playerCount,
    theme: config.theme ?? DEFAULT_CONFIG.theme,
    boardSize: config.boardSize ?? DEFAULT_CONFIG.boardSize,
  };
  if (!validateConfig(value)) throw new RangeError('Invalid Memory setup configuration.');
  return value;
}

function randomUnit(rng) {
  const value = rng();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random source must return a finite value in [0, 1).');
  return value;
}

export function shuffleCopy(items, rng = Math.random) {
  if (!Array.isArray(items) || typeof rng !== 'function') throw new TypeError('Shuffle requires an array and a random function.');
  const shuffled = items.slice();
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(randomUnit(rng) * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

export function createDeck(config, rng = Math.random) {
  const setup = normalizeConfig(config);
  const pairCount = (setup.boardSize * setup.boardSize) / 2;
  const pairs = Array.from({ length: pairCount }, (_, index) => ({
    pairKey: `pair-${index + 1}`,
    face: setup.theme === 'numbers' ? String(index + 1) : ICON_FACES[index],
  }));
  const cards = pairs.flatMap((pair, index) => [0, 1].map((copy) => ({
    id: `tile-${index + 1}-${copy + 1}`,
    pairKey: pair.pairKey,
    face: pair.face,
  })));
  return shuffleCopy(cards, rng);
}

export function createGame(config = DEFAULT_CONFIG, rng = Math.random) {
  const setup = normalizeConfig(config);
  return {
    config: setup,
    tiles: createDeck(setup, rng),
    phase: 'playing',
    activePlayerIndex: 0,
    faceUpTileIds: [],
    matchedTileIds: [],
    pairsByPlayer: Array(setup.mode === 'solo' ? 1 : setup.playerCount).fill(0),
    attempts: 0,
    mismatchToken: 0,
  };
}

function isSelectable(game, tileId) {
  return game.phase === 'playing' &&
    game.tiles.some((tile) => tile.id === tileId) &&
    !game.matchedTileIds.includes(tileId) &&
    !game.faceUpTileIds.includes(tileId) &&
    game.faceUpTileIds.length < 2;
}

export function selectTile(game, tileId) {
  if (!game || !isSelectable(game, tileId)) return game;
  const faceUpTileIds = [...game.faceUpTileIds, tileId];
  if (faceUpTileIds.length < 2) return { ...game, faceUpTileIds };

  const [firstId, secondId] = faceUpTileIds;
  const first = game.tiles.find((tile) => tile.id === firstId);
  const second = game.tiles.find((tile) => tile.id === secondId);
  const attempts = game.attempts + 1;
  if (first.pairKey !== second.pairKey) {
    return { ...game, faceUpTileIds, attempts, phase: 'mismatch', mismatchToken: game.mismatchToken + 1 };
  }

  const matchedTileIds = [...game.matchedTileIds, firstId, secondId];
  const pairsByPlayer = game.pairsByPlayer.slice();
  pairsByPlayer[game.activePlayerIndex] += 1;
  return {
    ...game,
    faceUpTileIds: [],
    matchedTileIds,
    pairsByPlayer,
    attempts,
    phase: matchedTileIds.length === game.tiles.length ? 'complete' : 'playing',
  };
}

export function resolveMismatch(game, token = game?.mismatchToken) {
  if (!game || game.phase !== 'mismatch' || token !== game.mismatchToken) return game;
  const activePlayerIndex = game.config.mode === 'hot-seat'
    ? (game.activePlayerIndex + 1) % game.config.playerCount
    : game.activePlayerIndex;
  return { ...game, phase: 'playing', faceUpTileIds: [], activePlayerIndex };
}

export function getWinners(game) {
  if (!game || game.phase !== 'complete' || game.config.mode !== 'hot-seat') return [];
  const maxPairs = Math.max(...game.pairsByPlayer);
  return game.pairsByPlayer.flatMap((pairs, index) => pairs === maxPairs ? [index] : []);
}

export function getResultText(game) {
  if (!game || game.phase !== 'complete') return '';
  if (game.config.mode === 'solo') return 'All pairs found.';
  const winners = getWinners(game).map((index) => `Player ${index + 1}`);
  return winners.length > 1 ? `Draw: ${winners.join(' and ')} tie.` : `${winners[0]} wins.`;
}
