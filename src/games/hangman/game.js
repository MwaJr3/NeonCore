import { selectWord } from './words.js';

export const MAX_WRONG_GUESSES = 8;
const LETTER_PATTERN = /^[A-Z]$/;
export function createMatch(category, randomSource = Math.random) {
  const word = selectWord(category, randomSource);
  return { version: 1, category, word, guessedLetters: [], paused: false };
}

export function getWrongCount(match) {
  if (!match || typeof match.word !== 'string' || !Array.isArray(match.guessedLetters)) return 0;
  const letters = new Set(match.word.replace(/[ -]/g, ''));
  return new Set(match.guessedLetters.filter((letter) => LETTER_PATTERN.test(letter) && !letters.has(letter))).size;
}

export function getRevealedPattern(match) {
  if (!match || typeof match.word !== 'string' || !Array.isArray(match.guessedLetters)) return [];
  const guessed = new Set(match.guessedLetters);
  return [...match.word].map((character) => character === ' ' || character === '-' || guessed.has(character) ? character : '_');
}

export function getOutcome(match) {
  if (!match || typeof match.word !== 'string' || !Array.isArray(match.guessedLetters)) return 'playing';
  const letters = new Set(match.word.replace(/[ -]/g, ''));
  const guessed = new Set(match.guessedLetters);
  if ([...letters].every((letter) => guessed.has(letter))) return 'won';
  if (getWrongCount(match) >= MAX_WRONG_GUESSES) return 'lost';
  return 'playing';
}

export function guessLetter(match, input) {
  if (getOutcome(match) !== 'playing' || match.paused === true || typeof input !== 'string') return match;
  const letter = input.toUpperCase();
  if (!LETTER_PATTERN.test(letter) || match.guessedLetters.includes(letter)) return match;
  return { ...match, guessedLetters: [...match.guessedLetters, letter] };
}

export function setMatchPaused(match, paused) {
  if (!match || typeof paused !== 'boolean' || getOutcome(match) !== 'playing') return match;
  if (match.paused === paused) return match;
  return { ...match, paused };
}
