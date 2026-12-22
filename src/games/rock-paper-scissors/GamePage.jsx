import { useRef, useState } from 'react';
import SiteHeader from '../../components/SiteHeader.jsx';
import { CHOICES, createInitialState, createMatchId, getOutcome, playRound, resetScores, switchVariant } from './game.js';
import { loadGameRecord, saveGameRecord } from './storage.js';
import './rock-paper-scissors.scss';

const ACTIONS = Object.freeze({
  rock: { label: 'Rock', symbol: '◆' },
  paper: { label: 'Paper', symbol: '▤' },
  scissors: { label: 'Scissors', symbol: '✂' },
  lizard: { label: 'Lizard', symbol: '◇' },
  spock: { label: 'Spock', symbol: '★' },
});
function outcomeText(outcome) { return outcome === 'win' ? 'You win.' : outcome === 'loss' ? 'Computer wins.' : 'It is a draw.'; }
function choiceLabel(choice) { return ACTIONS[choice]?.label || choice; }

export default function GamePage() {
  const [loaded] = useState(() => loadGameRecord());
  const [state, setState] = useState(() => createInitialState(loaded.record));
  const [storageWarning, setStorageWarning] = useState(loaded.warning || !loaded.available);
  const [roundWarning, setRoundWarning] = useState('');
  const [readyForNextRound, setReadyForNextRound] = useState(false);
  const [announcement, setAnnouncement] = useState(() => loaded.record.lastRound
    ? `Last round: ${outcomeText(loaded.record.lastRound.outcome)}`
    : 'Choose your move.');
  const firstChoiceRef = useRef(null);

  function persist(next) { setStorageWarning(!saveGameRecord(undefined, next)); }

  function choose(playerChoice) {
    if (!CHOICES[state.variant].includes(playerChoice)) return;
    try {
      const next = playRound(state, playerChoice, { rng: Math.random, idFactory: createMatchId });
      if (next === state) return;
      setState(next);
      setReadyForNextRound(false);
      const round = next.lastRound;
      setAnnouncement(`${outcomeText(round.outcome)} You chose ${choiceLabel(round.playerChoice)}; the computer chose ${choiceLabel(round.computerChoice)}.`);
      setRoundWarning('');
      persist(next);
    } catch {
      setRoundWarning('The computer choice could not be generated. Your scores are unchanged; choose again.');
    }
  }

  function changeVariant(event) {
    const next = switchVariant(state, event.target.value);
    if (next === state) return;
    setState(next);
    setAnnouncement('Variant changed. Choose your move. Your cumulative scores are unchanged.');
    setRoundWarning('');
    persist(next);
  }

  function reset() {
    const next = resetScores(state);
    setState(next);
    setAnnouncement('Scores reset. Choose your move.');
    setRoundWarning('');
    persist(next);
  }

  function playAgain() {
    setReadyForNextRound(true);
    setAnnouncement('Ready for another round. Choose your move.');
    firstChoiceRef.current?.focus();
  }

  const lastRound = state.lastRound;
  return <div className="game-page rps-page">
    <a className="skip-link" href="#main-content">Skip to game</a>
    <SiteHeader currentPath="/games/rock-paper-scissors" />
    <main id="main-content" className="rps-main">
      <header className="rps-heading">
        <p className="game-kicker">NEONCORE / versus protocol</p>
        <h1>Rock, Paper, Scissors</h1>
        <p>Pick your move. The computer answers once. Scores stay on this device.</p>
      </header>
      <section className="rps-arena" aria-label="Rock, Paper, Scissors game">
        <div className="rps-arena__top">
          <div><p className="rps-kicker">Round control</p><h2>Choose your move</h2></div>
          <label htmlFor="rps-variant">Ruleset
            <select id="rps-variant" value={state.variant} onChange={changeVariant}>
              <option value="standard">Rock / Paper / Scissors</option>
              <option value="rpsls">Rock / Paper / Scissors / Lizard / Spock</option>
            </select>
          </label>
        </div>
        <p className="rps-status" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
        <div className={`rps-choices rps-choices--${state.variant}`} aria-label="Choose your move">
          {CHOICES[state.variant].map((choice, index) => <button
            className={`rps-choice rps-choice--${choice}`}
            key={choice}
            ref={index === 0 ? firstChoiceRef : undefined}
            type="button"
            aria-label={`Choose ${choiceLabel(choice)}`}
            onClick={() => choose(choice)}
          ><span className="rps-choice__symbol" aria-hidden="true">{ACTIONS[choice].symbol}</span><span>{choiceLabel(choice)}</span></button>)}
        </div>
        {lastRound && !readyForNextRound && <div className="rps-result" aria-label="Last round result">
          <p className="rps-kicker">Last round</p><h2>{outcomeText(lastRound.outcome)}</h2>
          <p>You: <strong>{choiceLabel(lastRound.playerChoice)}</strong><span aria-hidden="true"> · </span>Computer: <strong>{choiceLabel(lastRound.computerChoice)}</strong></p>
          <button className="rps-secondary" type="button" onClick={playAgain}>Play another round</button>
        </div>}
        <div className="rps-scoreboard" aria-label="Cumulative scoreboard">
          <div><span>You</span><strong>{state.scores.playerWins}</strong><small>Wins</small></div>
          <div><span>Computer</span><strong>{state.scores.computerWins}</strong><small>Wins</small></div>
          <div><span>Draws</span><strong>{state.scores.draws}</strong><small>Rounds tied</small></div>
        </div>
        <div className="rps-actions"><button className="rps-secondary" type="button" onClick={reset}>Reset scores</button></div>
        <details className="rps-rules">
          <summary>Rules</summary>
          <p>Rock crushes scissors. Paper covers rock. Scissors cuts paper.</p>
          {state.variant === 'rpsls' && <p>Rock crushes scissors and lizard; paper covers rock and disproves Spock; scissors cuts paper and decapitates lizard; lizard eats paper and poisons Spock; Spock smashes scissors and vaporizes rock.</p>}
          <p>A matching choice is a draw. Every accepted choice creates one completed round.</p>
        </details>
        {storageWarning && <p className="rps-warning" role="status">Browser storage is unavailable or could not save this round. Play continues, but the latest score may not survive refresh.</p>}
        {roundWarning && <p className="rps-warning" role="status">{roundWarning}</p>}
      </section>
    </main>
  </div>;
}
