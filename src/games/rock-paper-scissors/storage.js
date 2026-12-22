import { CHOICES, getOutcome, toRecord } from './game.js';

export const STORAGE_KEY = 'neoncore.rps.v1';
const ROOT_KEYS = ['version', 'variant', 'scores', 'lastRound'];
const SCORE_KEYS = ['playerWins', 'computerWins', 'draws'];
const ROUND_KEYS = ['matchId', 'playerChoice', 'computerChoice', 'outcome'];
export const DEFAULT_RECORD = Object.freeze({ version: 1, variant: 'standard', scores: Object.freeze({ playerWins: 0, computerWins: 0, draws: 0 }), lastRound: null });

function isObject(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
function exactKeys(value, keys) { return isObject(value) && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key)); }

export function validateRecord(value) {
  if (!exactKeys(value, ROOT_KEYS) || value.version !== 1 || !CHOICES[value.variant]) return false;
  if (!exactKeys(value.scores, SCORE_KEYS) || !SCORE_KEYS.every((key) => Number.isSafeInteger(value.scores[key]) && value.scores[key] >= 0)) return false;
  if (value.lastRound === null) return true;
  const round = value.lastRound;
  if (!exactKeys(round, ROUND_KEYS) || typeof round.matchId !== 'string' || !round.matchId.trim()) return false;
  if (!CHOICES[value.variant].includes(round.playerChoice) || !CHOICES[value.variant].includes(round.computerChoice)) return false;
  try { return getOutcome(value.variant, round.playerChoice, round.computerChoice) === round.outcome; } catch { return false; }
}

function defaultRecord() { return { version: 1, variant: 'standard', scores: { playerWins: 0, computerWins: 0, draws: 0 }, lastRound: null }; }
function cloneRecord(record) { return { version: 1, variant: record.variant, scores: { ...record.scores }, lastRound: record.lastRound ? { ...record.lastRound } : null }; }

export function loadGameRecord(storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return { record: defaultRecord(), available: false, warning: true };
    const text = target.getItem(STORAGE_KEY);
    if (text === null) return { record: defaultRecord(), available: true, warning: false };
    let value;
    try { value = JSON.parse(text); } catch { return { record: defaultRecord(), available: true, warning: true }; }
    return validateRecord(value)
      ? { record: cloneRecord(value), available: true, warning: false }
      : { record: defaultRecord(), available: true, warning: true };
  } catch {
    return { record: defaultRecord(), available: false, warning: true };
  }
}

export function saveGameRecord(storage, stateOrRecord) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target || !stateOrRecord) return false;
    const record = stateOrRecord.activeMatchId !== undefined || stateOrRecord.issuedMatchIds !== undefined
      ? toRecord(stateOrRecord)
      : cloneRecord(stateOrRecord);
    if (!validateRecord(record)) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
