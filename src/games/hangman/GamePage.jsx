import { useEffect, useState } from 'react';
import SiteHeader from '../../components/SiteHeader.jsx';
import { createMatch, getOutcome, guessLetter, setMatchPaused } from './game.js';
import { CATEGORY_IDS, CATEGORY_LABELS } from './words.js';
import { clearGameState, loadGameState, saveGameState } from './storage.js';
import HangmanBoard from './HangmanBoard.jsx';
import LetterKeyboard from './LetterKeyboard.jsx';
import './hangman.scss';

function initialScreen(match) {
  if (!match) return 'menu';
  if (match.paused) return 'paused';
  const outcome = getOutcome(match);
  return outcome === 'playing' ? 'playing' : outcome;
}

export default function GamePage() {
  const [loaded] = useState(() => loadGameState());
  const [match, setMatch] = useState(() => loaded.state);
  const [screen, setScreen] = useState(() => initialScreen(loaded.state));
  const [storageWarning, setStorageWarning] = useState(() => !loaded.available || Boolean(loaded.notice));
  const [clearWarning, setClearWarning] = useState(false);

  useEffect(() => {
    document.querySelector('[data-screen-heading]')?.focus();
  }, [screen]);

  function persist(next) {
    const saved = saveGameState(undefined, next);
    if (saved) {
      setStorageWarning(false);
      setClearWarning(false);
    } else {
      setStorageWarning(true);
    }
    return saved;
  }

  function begin(category) {
    const next = createMatch(category);
    setMatch(next);
    setScreen('playing');
    persist(next);
  }

  function discardAndNavigate(destination) {
    const cleared = clearGameState();
    if (cleared) {
      setStorageWarning(false);
      setClearWarning(false);
    } else {
      setClearWarning(true);
    }
    setMatch(null);
    setScreen(destination);
  }

  function makeGuess(letter) {
    if (screen !== 'playing' || !match) return;
    const next = guessLetter(match, letter);
    if (next === match) return;
    setMatch(next);
    const outcome = getOutcome(next);
    if (outcome === 'won' || outcome === 'lost') setScreen(outcome);
    persist(next);
  }

  function pause() {
    const next = setMatchPaused(match, true);
    if (next === match) return;
    setMatch(next);
    setScreen('paused');
    persist(next);
  }

  function continueGame() {
    const next = setMatchPaused(match, false);
    if (next === match) return;
    setMatch(next);
    setScreen('playing');
    persist(next);
  }

  function playAgain() {
    if (!match) return;
    begin(match.category);
  }

  function onPhysicalKey(event) {
    if (screen !== 'playing' || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName))) return;
    if (/^[a-z]$/i.test(event.key)) makeGuess(event.key);
  }

  const outcome = match ? getOutcome(match) : 'playing';
  const statusText = screen === 'playing' ? `Category: ${CATEGORY_LABELS[match.category]}. Guess a letter.` :
    screen === 'paused' ? 'Game paused. Your word and guesses are saved.' :
      screen === 'won' ? `You found ${match?.word}.` :
        screen === 'lost' ? `Out of guesses. The word was ${match?.word}.` : '';
  const headingByScreen = {
    menu: 'Ready to guess?',
    instructions: 'How to play',
    categories: 'Choose a category',
    playing: 'Your turn',
    paused: 'Game paused',
    won: 'Word solved',
    lost: 'Out of guesses',
  };

  return <div className="game-page hangman-page">
    <a className="skip-link" href="#main-content">Skip to game</a>
    <SiteHeader currentPath="/games/hangman" />
    <main id="main-content" className="hangman-main" onKeyDown={onPhysicalKey}>
      <header className="game-heading hangman-heading">
        <p className="game-kicker">NEONCORE / local arena</p>
        <h1>Hangman</h1>
        <p>Find the hidden word before you run out of guesses.</p>
      </header>

      {(storageWarning || clearWarning) && <p className="hangman-warning" role="status" aria-live="polite">
        {clearWarning ? 'The saved match could not be cleared. It may reappear after refresh.' :
          loaded.notice || 'Browser storage could not save your game. Play continues, but progress may not survive refresh.'}
      </p>}

      <section className={`hangman-flow hangman-flow--${screen}`} aria-label="Hangman game">
        <h2 className="hangman-screen-heading" data-screen-heading tabIndex="-1">{headingByScreen[screen]}</h2>

        {screen === 'menu' && <div className="hangman-menu">
          <p>Pick a category, then guess one letter at a time. You have eight wrong guesses.</p>
          <button className="hangman-primary" type="button" onClick={() => setScreen('categories')}>Start game</button>
          <button className="hangman-secondary" type="button" onClick={() => setScreen('instructions')}>How to play</button>
        </div>}

        {screen === 'instructions' && <div className="hangman-instructions">
          <p>Choose one of six categories. The hidden answer may contain spaces or hyphens, which are shown from the start.</p>
          <p>Guess with the A–Z buttons or your physical keyboard. Each new incorrect letter uses one of eight chances. Repeated letters do not count again.</p>
          <p>Reveal every letter to win. Pause to resume the same word, choose another category, or quit to the menu.</p>
          <button className="hangman-primary" type="button" onClick={() => setScreen('categories')}>Choose a category</button>
          <button className="hangman-secondary" type="button" onClick={() => setScreen('menu')}>Back to menu</button>
        </div>}

        {screen === 'categories' && <div className="hangman-categories">
          <p>Choose a word pack for your next round.</p>
          <div className="hangman-category-grid">
            {CATEGORY_IDS.map((category) => <button className="hangman-category" key={category} type="button" onClick={() => begin(category)}>
              <span>{CATEGORY_LABELS[category]}</span><span aria-hidden="true">›</span>
            </button>)}
          </div>
          <button className="hangman-secondary" type="button" onClick={() => setScreen('menu')}>Back to menu</button>
        </div>}

        {match && ['playing', 'paused', 'won', 'lost'].includes(screen) && <div className="hangman-match">
          <div className="hangman-match__meta"><span>{CATEGORY_LABELS[match.category]}</span><span>{outcome === 'playing' ? '8 wrong guesses max' : outcome === 'won' ? 'Solved' : 'Round over'}</span></div>
          <HangmanBoard match={match} />
          <p className="hangman-status" role="status" aria-live="polite">{statusText}</p>
          {screen === 'playing' && <>
            <LetterKeyboard guessedLetters={match.guessedLetters} onGuess={makeGuess} />
            <div className="hangman-actions"><button className="hangman-secondary" type="button" onClick={pause}>Pause game</button></div>
          </>}
          {screen === 'paused' && <div className="hangman-result-actions">
            <p>Your exact match is saved. Continue when you are ready.</p>
            <button className="hangman-primary" type="button" onClick={continueGame}>Continue</button>
            <button className="hangman-secondary" type="button" onClick={() => discardAndNavigate('categories')}>New Category</button>
            <button className="hangman-secondary" type="button" onClick={() => discardAndNavigate('menu')}>Quit Game</button>
          </div>}
          {(screen === 'won' || screen === 'lost') && <div className="hangman-result-actions">
            <p>{screen === 'won' ? `You solved ${match.word}.` : `The word was ${match.word}.`}</p>
            <button className="hangman-primary" type="button" onClick={playAgain}>Play Again</button>
            <button className="hangman-secondary" type="button" onClick={() => discardAndNavigate('categories')}>New Category</button>
            <button className="hangman-secondary" type="button" onClick={() => discardAndNavigate('menu')}>Quit Game</button>
          </div>}
        </div>}
      </section>
    </main>
  </div>;
}
