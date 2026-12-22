import { describe, expect, it, vi } from 'vitest';
import { applyCompletedRound, CHOICES, chooseComputerAction, createInitialState, getOutcome, OUTCOMES, playRound, resetScores, switchVariant, toRecord } from './game.js';

const zeroScores = { playerWins: 0, computerWins: 0, draws: 0 };

describe('Rock/Paper/Scissors rules and round identity', () => {
  it('contains complete canonical matrices and symmetric non-draw outcomes', () => {
    for (const variant of ['standard', 'rpsls']) {
      const choices = CHOICES[variant];
      expect(choices).toHaveLength(variant === 'standard' ? 3 : 5);
      for (const player of choices) for (const computer of choices) {
        const result = getOutcome(variant, player, computer);
        expect(['win', 'loss', 'draw']).toContain(result);
        expect(getOutcome(variant, computer, player)).toBe(result === 'win' ? 'loss' : result === 'loss' ? 'win' : 'draw');
      }
      expect(choices.every((choice) => getOutcome(variant, choice, choice) === 'draw')).toBe(true);
    }
    expect(Object.values(OUTCOMES.standard).flatMap(Object.values).flat()).toHaveLength(9);
    expect(Object.values(OUTCOMES.rpsls).flatMap(Object.values).flat()).toHaveLength(25);
  });

  it('matches the canonical RPSLS rule relationships', () => {
    expect(getOutcome('rpsls', 'rock', 'scissors')).toBe('win');
    expect(getOutcome('rpsls', 'rock', 'lizard')).toBe('win');
    expect(getOutcome('rpsls', 'paper', 'spock')).toBe('win');
    expect(getOutcome('rpsls', 'scissors', 'lizard')).toBe('win');
    expect(getOutcome('rpsls', 'lizard', 'spock')).toBe('win');
    expect(getOutcome('rpsls', 'spock', 'rock')).toBe('win');
  });

  it('uses exactly one validated RNG draw and stable choice order', () => {
    const rng = vi.fn(() => 0.5);
    expect(chooseComputerAction('standard', rng)).toBe('paper');
    expect(rng).toHaveBeenCalledTimes(1);
    expect(chooseComputerAction('rpsls', () => 0.999999)).toBe('spock');
    for (const invalid of [-1, 1, NaN, Infinity, -Infinity]) expect(() => chooseComputerAction('standard', () => invalid)).toThrow(RangeError);
  });

  it('scores a completed round once, rejects duplicates/stale IDs and creates a fresh ID after refresh', () => {
    const state = createInitialState({ version: 1, variant: 'standard', scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null });
    const first = playRound(state, 'rock', { rng: () => 0.99, idFactory: () => 'round-1' });
    expect(first.lastRound).toEqual({ matchId: 'round-1', playerChoice: 'rock', computerChoice: 'scissors', outcome: 'win' });
    expect(first.scores).toEqual({ playerWins: 1, computerWins: 0, draws: 0 });
    expect(first.activeMatchId).toBeNull();
    const stale = { ...first, activeMatchId: 'round-1' };
    expect(applyCompletedRound(stale, first.lastRound)).toBe(stale);

    const persisted = toRecord(first);
    expect(persisted).not.toHaveProperty('activeMatchId');
    const refreshed = createInitialState(persisted);
    expect(refreshed.activeMatchId).toBeNull();
    expect(applyCompletedRound(refreshed, first.lastRound)).toBe(refreshed);
    const second = playRound(refreshed, 'paper', { rng: () => 0, idFactory: () => 'round-2' });
    expect(second.lastRound.matchId).toBe('round-2');
    expect(applyCompletedRound({ ...second, activeMatchId: 'round-2' }, first.lastRound).scores).toEqual(second.scores);
  });

  it('does not mutate score state when the ID, result, choice or RNG is invalid', () => {
    const state = createInitialState();
    expect(playRound(state, 'lizard', { rng: () => 0, idFactory: () => 'bad-choice' })).toBe(state);
    expect(() => playRound(state, 'rock', { rng: () => 1, idFactory: () => 'bad-rng' })).toThrow(RangeError);
    expect(() => playRound(state, 'rock', { rng: () => 0, idFactory: () => '  ' })).toThrow(RangeError);
    const active = { ...state, activeMatchId: 'current' };
    expect(applyCompletedRound(active, { matchId: 'stale', playerChoice: 'rock', computerChoice: 'scissors', outcome: 'win' })).toBe(active);
    expect(applyCompletedRound(active, { matchId: 'current', playerChoice: 'rock', computerChoice: 'paper', outcome: 'win' })).toBe(active);
    expect(state.scores).toEqual(zeroScores);
  });

  it('preserves cumulative scores on variant change and reset preserves the selected variant', () => {
    const state = createInitialState({ version: 1, variant: 'standard', scores: { playerWins: 4, computerWins: 2, draws: 3 }, lastRound: null });
    const extended = switchVariant(state, 'rpsls');
    expect(extended.scores).toEqual(state.scores);
    expect(extended.lastRound).toBeNull();
    expect(resetScores(extended)).toMatchObject({ variant: 'rpsls', scores: zeroScores, lastRound: null });
  });
});
