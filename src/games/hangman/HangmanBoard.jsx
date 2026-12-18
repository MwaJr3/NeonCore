import { getOutcome, getRevealedPattern, getWrongCount, MAX_WRONG_GUESSES } from './game.js';

function HangmanDrawing({ errors }) {
  return <svg className="hangman-drawing" viewBox="0 0 180 170" aria-hidden="true" focusable="false">
    <path className="hangman-scaffold" d="M25 150h130M50 150V20h72v18" />
    {errors >= 1 && <circle className="hangman-part" cx="122" cy="52" r="15" />}
    {errors >= 2 && <path className="hangman-part" d="M122 67v42" />}
    {errors >= 3 && <path className="hangman-part" d="m122 78-22 18" />}
    {errors >= 4 && <path className="hangman-part" d="m122 78 22 18" />}
    {errors >= 5 && <path className="hangman-part" d="m122 109-20 25" />}
    {errors >= 6 && <path className="hangman-part" d="m122 109 20 25" />}
    {errors >= 7 && <path className="hangman-detail" d="M116 48h2m10 0h2m-10 9 4 3 4-3" />}
    {errors >= 8 && <path className="hangman-detail" d="m104 23 11 11m0-11-11 11" />}
  </svg>;
}

export default function HangmanBoard({ match }) {
  const pattern = getRevealedPattern(match);
  const errors = getWrongCount(match);
  const outcome = getOutcome(match);
  const revealed = pattern.filter((character) => character !== '_' && character !== ' ' && character !== '-').length;
  const totalLetters = [...match.word].filter((character) => character !== ' ' && character !== '-').length;
  const spokenPattern = pattern.map((character) => character === '_' ? 'blank' : character === ' ' ? 'space' : character === '-' ? 'hyphen' : character).join(', ');

  return <section className="hangman-board" aria-label="Hangman board">
    <div className="hangman-board__drawing"><HangmanDrawing errors={errors} /></div>
    <div className="hangman-board__word" role="group" aria-label={`Word pattern: ${spokenPattern}`}>
      {pattern.map((character, index) => character === ' ' || character === '-' ?
        <span className="hangman-separator" aria-hidden="true" key={`${character}-${index}`}>{character}</span> :
        <span className={`hangman-tile${character !== '_' ? ' is-revealed' : ''}`} aria-hidden="true" key={index}>{character === '_' ? '' : character}</span>)}
    </div>
    <p className="hangman-health" role="status" aria-live="polite">
      {outcome === 'playing' ? `${MAX_WRONG_GUESSES - errors} of ${MAX_WRONG_GUESSES} wrong guesses remaining. ${revealed} of ${totalLetters} letters revealed.` :
        outcome === 'won' ? `All ${totalLetters} letters revealed.` : `No wrong guesses remaining. The word was ${match.word}.`}
    </p>
  </section>;
}
