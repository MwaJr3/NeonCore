import { getOutcome, getWrongCount, MAX_WRONG_GUESSES } from './game.js';
import { CATEGORY_IDS, WORDS, validateDictionaries } from './words.js';

export const STORAGE_KEY = 'neoncore.hangman.v1';
const RECORD_KEYS = ['version', 'category', 'word', 'guessedLetters', 'paused'];
const WORD_PATTERN = /^[A-Z]+(?:[ -][A-Z]+)*$/;
const LETTER_PATTERN = /^[A-Z]$/;

function matchingWords(category, wordLists) {
  try {
    const dictionaries = validateDictionaries(wordLists);
    return dictionaries[category];
  } catch {
    return null;
  }
}

export function validateState(value, wordLists = WORDS) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  if (keys.length !== RECORD_KEYS.length || RECORD_KEYS.some((key) => !Object.hasOwn(value, key))) return false;
  if (value.version !== 1 || !CATEGORY_IDS.includes(value.category) || typeof value.paused !== 'boolean') return false;
  if (typeof value.word !== 'string' || !WORD_PATTERN.test(value.word)) return false;
  const words = matchingWords(value.category, wordLists);
  if (!words || !words.includes(value.word)) return false;
  if (!Array.isArray(value.guessedLetters)) return false;
  const guesses = new Set();
  for (const letter of value.guessedLetters) {
    if (typeof letter !== 'string' || !LETTER_PATTERN.test(letter) || guesses.has(letter)) return false;
    guesses.add(letter);
  }
  const wrongCount = getWrongCount(value);
  if (wrongCount > MAX_WRONG_GUESSES) return false;
  const hasWon = getOutcome({ ...value, guessedLetters: value.guessedLetters.filter((letter) => value.word.includes(letter)) }) === 'won';
  const hasLost = wrongCount >= MAX_WRONG_GUESSES;
  if (hasWon && hasLost) return false;
  if (value.paused && (hasWon || hasLost)) return false;
  return true;
}

export function loadGameState(storage, wordLists = WORDS) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return { state: null, available: false, notice: 'Browser storage is unavailable. Hangman progress cannot be restored.' };
    const text = target.getItem(STORAGE_KEY);
    if (!text) return { state: null, available: true, notice: '' };
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      return { state: null, available: true, notice: 'A saved Hangman match could not be read. Starting a new game.' };
    }
    if (!validateState(value, wordLists)) return { state: null, available: true, notice: 'A saved Hangman match was invalid. Starting a new game.' };
    return {
      state: {
        version: 1,
        category: value.category,
        word: value.word,
        guessedLetters: value.guessedLetters.slice(),
        paused: value.paused,
      },
      available: true,
      notice: '',
    };
  } catch {
    return { state: null, available: false, notice: 'Browser storage is unavailable. Hangman progress cannot be restored.' };
  }
}

export function saveGameState(storage, state, wordLists = WORDS) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target || !state) return false;
    const record = {
      version: 1,
      category: state.category,
      word: state.word,
      guessedLetters: Array.isArray(state.guessedLetters) ? state.guessedLetters.slice() : state.guessedLetters,
      paused: state.paused,
    };
    if (!validateState(record, wordLists)) return false;
    target.setItem(STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function clearGameState(storage) {
  try {
    const target = storage === undefined ? globalThis.localStorage : storage;
    if (!target) return false;
    target.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
