const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function LetterKeyboard({ guessedLetters, onGuess, disabled = false }) {
  return <div className="hangman-keyboard" role="group" aria-label="Choose a letter">
    {LETTERS.map((letter) => {
      const guessed = guessedLetters.includes(letter);
      return <button
        className={`hangman-key${guessed ? ' is-used' : ''}`}
        type="button"
        key={letter}
        disabled={disabled || guessed}
        aria-label={`${letter}${guessed ? ', already guessed' : ''}`}
        aria-pressed={guessed}
        onClick={() => onGuess(letter)}
      >{letter}</button>;
    })}
  </div>;
}
