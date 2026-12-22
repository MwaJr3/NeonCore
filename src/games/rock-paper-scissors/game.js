export const CHOICES = Object.freeze({
  standard: Object.freeze(['rock', 'paper', 'scissors']),
  rpsls: Object.freeze(['rock', 'paper', 'scissors', 'lizard', 'spock']),
});

export const OUTCOMES = Object.freeze({
  standard: Object.freeze({
    rock: Object.freeze({ rock: 'draw', paper: 'loss', scissors: 'win' }),
    paper: Object.freeze({ rock: 'win', paper: 'draw', scissors: 'loss' }),
    scissors: Object.freeze({ rock: 'loss', paper: 'win', scissors: 'draw' }),
  }),
  rpsls: Object.freeze({
    rock: Object.freeze({ rock: 'draw', paper: 'loss', scissors: 'win', lizard: 'win', spock: 'loss' }),
    paper: Object.freeze({ rock: 'win', paper: 'draw', scissors: 'loss', lizard: 'loss', spock: 'win' }),
    scissors: Object.freeze({ rock: 'loss', paper: 'win', scissors: 'draw', lizard: 'win', spock: 'loss' }),
    lizard: Object.freeze({ rock: 'loss', paper: 'win', scissors: 'loss', lizard: 'draw', spock: 'win' }),
    spock: Object.freeze({ rock: 'win', paper: 'loss', scissors: 'win', lizard: 'loss', spock: 'draw' }),
  }),
});

export function getOutcome(variant, playerChoice, computerChoice) {
  const outcome = OUTCOMES[variant]?.[playerChoice]?.[computerChoice];
  if (!outcome) throw new RangeError('Unsupported variant or choice.');
  return outcome;
}

export function chooseComputerAction(variant, rng = Math.random) {
  const choices = CHOICES[variant];
  if (!choices || typeof rng !== 'function') throw new RangeError('Unsupported variant or random source.');
  const draw = rng();
  if (!Number.isFinite(draw) || draw < 0 || draw >= 1) throw new RangeError('Random source must return a finite value in [0, 1).');
  return choices[Math.floor(draw * choices.length)];
}

let idCounter = 0;
export function createMatchId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  idCounter += 1;
  return `round-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createInitialState(record) {
  const source = record || { version: 1, variant: 'standard', scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null };
  return {
    version: 1,
    variant: source.variant,
    scores: { ...source.scores },
    lastRound: source.lastRound ? { ...source.lastRound } : null,
    activeMatchId: null,
    issuedMatchIds: source.lastRound ? [source.lastRound.matchId] : [],
  };
}

export function applyCompletedRound(state, round) {
  if (!state || !round || !state.activeMatchId || round.matchId !== state.activeMatchId || state.lastRound?.matchId === round.matchId) return state;
  if (!CHOICES[state.variant]?.includes(round.playerChoice) || !CHOICES[state.variant]?.includes(round.computerChoice)) return state;
  let outcome;
  try { outcome = getOutcome(state.variant, round.playerChoice, round.computerChoice); } catch { return state; }
  if (round.outcome !== outcome) return state;
  const scores = { ...state.scores };
  if (outcome === 'win') scores.playerWins += 1;
  else if (outcome === 'loss') scores.computerWins += 1;
  else scores.draws += 1;
  return {
    ...state,
    activeMatchId: null,
    scores,
    lastRound: { matchId: round.matchId, playerChoice: round.playerChoice, computerChoice: round.computerChoice, outcome },
  };
}

function uniqueId(state, idFactory) {
  const matchId = idFactory();
  if (typeof matchId !== 'string' || !matchId.trim() || (state.issuedMatchIds || []).includes(matchId)) throw new RangeError('A fresh non-empty match ID is required.');
  return matchId;
}

export function playRound(state, playerChoice, { rng = Math.random, idFactory = createMatchId } = {}) {
  if (!state || state.activeMatchId || !CHOICES[state.variant]?.includes(playerChoice)) return state;
  const matchId = uniqueId(state, idFactory);
  const computerChoice = chooseComputerAction(state.variant, rng);
  const outcome = getOutcome(state.variant, playerChoice, computerChoice);
  const active = { ...state, activeMatchId: matchId, issuedMatchIds: [...(state.issuedMatchIds || []), matchId] };
  return applyCompletedRound(active, { matchId, playerChoice, computerChoice, outcome });
}

export function switchVariant(state, variant) {
  if (!state || !CHOICES[variant] || variant === state.variant) return state;
  return { ...state, variant, activeMatchId: null, lastRound: null };
}

export function resetScores(state) {
  if (!state) return state;
  return { ...state, activeMatchId: null, scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null };
}

export function toRecord(state) {
  return { version: 1, variant: state.variant, scores: { ...state.scores }, lastRound: state.lastRound ? { ...state.lastRound } : null };
}
