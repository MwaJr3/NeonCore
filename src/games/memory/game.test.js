import { describe, expect, it } from 'vitest';
import { createDeck, createGame, DEFAULT_CONFIG, getResultText, getWinners, ICON_FACES, resolveMismatch, selectTile, shuffleCopy, validateConfig } from './game.js';

const fixedRng = () => 0;
function matchingIds(game) {
  const byPair = new Map();
  for (const tile of game.tiles) byPair.set(tile.pairKey, [...(byPair.get(tile.pairKey) || []), tile.id]);
  return [...byPair.values()][0];
}
function differentIds(game) {
  return [game.tiles[0].id, game.tiles.find((tile) => tile.pairKey !== game.tiles[0].pairKey).id];
}
function finishWithPairs(counts) {
  let game = createGame({ ...DEFAULT_CONFIG, mode: 'hot-seat', playerCount: counts.length }, fixedRng);
  const pairs = [...new Set(game.tiles.map((tile) => tile.pairKey))].map((key) => game.tiles.filter((tile) => tile.pairKey === key));
  let pairIndex = 0;
  for (let player = 0; player < counts.length; player += 1) {
    if (player > 0 && counts[player] > 0) {
      const unmatched = game.tiles.filter((tile) => !game.matchedTileIds.includes(tile.id));
      const first = unmatched[0];
      const second = unmatched.find((tile) => tile.pairKey !== first.pairKey);
      game = resolveMismatch(selectTile(selectTile(game, first.id), second.id));
    }
    for (let pair = 0; pair < counts[player]; pair += 1) {
      const [first, second] = pairs[pairIndex++];
      game = selectTile(selectTile(game, first.id), second.id);
    }
  }
  return game;
}

describe('Memory rules and transitions', () => {
  it('validates supported setup and rejects unknown modes, themes, sizes and player counts', () => {
    expect(validateConfig(DEFAULT_CONFIG)).toBe(true);
    for (const bad of [
      { ...DEFAULT_CONFIG, mode: 'online' },
      { ...DEFAULT_CONFIG, theme: 'remote' },
      { ...DEFAULT_CONFIG, boardSize: 5 },
      { ...DEFAULT_CONFIG, playerCount: 5 },
    ]) expect(validateConfig(bad)).toBe(false);
  });

  it('creates 8- and 18-pair decks with exactly two unique tiles per pair', () => {
    for (const boardSize of [4, 6]) {
      for (const theme of ['numbers', 'icons']) {
        const deck = createDeck({ ...DEFAULT_CONFIG, boardSize, theme }, fixedRng);
        const pairCount = (boardSize * boardSize) / 2;
        expect(deck).toHaveLength(pairCount * 2);
        expect(new Set(deck.map((tile) => tile.id)).size).toBe(pairCount * 2);
        expect(new Set(deck.map((tile) => tile.pairKey)).size).toBe(pairCount);
        for (const key of new Set(deck.map((tile) => tile.pairKey))) expect(deck.filter((tile) => tile.pairKey === key)).toHaveLength(2);
        if (theme === 'icons') expect(ICON_FACES).toHaveLength(18);
      }
    }
  });

  it('shuffles a copied array deterministically and rejects invalid random values', () => {
    const input = ['a', 'b', 'c', 'd'];
    expect(shuffleCopy(input, fixedRng)).toEqual(['b', 'c', 'd', 'a']);
    expect(input).toEqual(['a', 'b', 'c', 'd']);
    for (const invalid of [-0.1, 1, NaN, Infinity, -Infinity]) expect(() => shuffleCopy(input, () => invalid)).toThrow(RangeError);
  });

  it('rejects missing, duplicate, matched and locked selections without mutation', () => {
    const game = createGame(DEFAULT_CONFIG, fixedRng);
    expect(selectTile(game, 'not-a-tile')).toBe(game);
    const [first] = game.tiles;
    const oneUp = selectTile(game, first.id);
    expect(oneUp.faceUpTileIds).toEqual([first.id]);
    expect(selectTile(oneUp, first.id)).toBe(oneUp);
    const [a, b] = differentIds(game);
    const mismatch = selectTile(selectTile(game, a), b);
    expect(mismatch.phase).toBe('mismatch');
    expect(selectTile(mismatch, game.tiles[2].id)).toBe(mismatch);
    expect(game.faceUpTileIds).toEqual([]);
  });

  it('keeps the turn after a pair, increments attempts on the second selection, and completes solo', () => {
    let game = createGame({ ...DEFAULT_CONFIG, boardSize: 4 }, fixedRng);
    const [a, b] = matchingIds(game);
    game = selectTile(game, a);
    expect(game.attempts).toBe(0);
    game = selectTile(game, b);
    expect(game.attempts).toBe(1);
    expect(game.matchedTileIds).toHaveLength(2);
    expect(game.activePlayerIndex).toBe(0);
    expect(game.pairsByPlayer).toEqual([1]);
    for (let pair = 1; pair < 8; pair += 1) {
      const unmatched = game.tiles.filter((tile) => !game.matchedTileIds.includes(tile.id));
      game = selectTile(selectTile(game, unmatched[0].id), unmatched[1].id);
    }
    expect(game.phase).toBe('complete');
    expect(game.attempts).toBe(8);
    expect(getWinners(game)).toEqual([]);
    expect(getResultText(game)).toBe('All pairs found.');
  });

  it('holds mismatch cards for resolution, rejects stale tokens, then passes the hot-seat turn', () => {
    let game = createGame({ ...DEFAULT_CONFIG, mode: 'hot-seat', playerCount: 3 }, fixedRng);
    const [a, b] = differentIds(game);
    game = selectTile(selectTile(game, a), b);
    const token = game.mismatchToken;
    expect(game.attempts).toBe(1);
    expect(resolveMismatch(game, token - 1)).toBe(game);
    const next = resolveMismatch(game, token);
    expect(next.phase).toBe('playing');
    expect(next.faceUpTileIds).toEqual([]);
    expect(next.activePlayerIndex).toBe(1);
  });

  it('keeps the solo player on a mismatch and reports multiplayer winners and ties', () => {
    let solo = createGame(DEFAULT_CONFIG, fixedRng);
    const [a, b] = differentIds(solo);
    solo = resolveMismatch(selectTile(selectTile(solo, a), b));
    expect(solo.activePlayerIndex).toBe(0);
    const winner = finishWithPairs([8, 0]);
    expect(getWinners(winner)).toEqual([0]);
    expect(getResultText(winner)).toBe('Player 1 wins.');
    const tie = finishWithPairs([4, 4]);
    expect(getWinners(tie)).toEqual([0, 1]);
    expect(getResultText(tie)).toBe('Draw: Player 1 and Player 2 tie.');
  });
});
