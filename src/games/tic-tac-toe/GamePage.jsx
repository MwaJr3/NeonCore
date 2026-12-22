import { useState } from 'react';
import SiteHeader from '../../components/SiteHeader.jsx';
import { createMatch, createMatchId, getNextPlayer, getOutcome, playMove } from './game.js';
import { loadGameState, saveGameState } from './storage.js';
import TicTacToeBoard from './TicTacToeBoard.jsx';
import './tic-tac-toe.scss';

function statusFor(match) {
  const outcome = getOutcome(match.board);
  if (outcome === 'draw') return 'It is a draw.';
  if (outcome === 'X' || outcome === 'O') return `${outcome} wins!`;
  const next = getNextPlayer(match.board);
  return match.mode === 'computer' ? (next === 'X' ? 'Your turn — X to move.' : 'Computer (O) to move.') : `${next} to move.`;
}

const BOOT_MATCH_ID = createMatchId();
function usableMatch(state) { return state || createMatch('local', undefined, () => BOOT_MATCH_ID); }

export default function GamePage() {
  const [loaded] = useState(() => loadGameState(undefined, () => BOOT_MATCH_ID));
  const [match, setMatch] = useState(() => usableMatch(loaded.state));
  const [storageWarning, setStorageWarning] = useState(!loaded.available || Boolean(loaded.warning));
  const outcome = getOutcome(match.board);

  function persist(next) {
    setStorageWarning(!saveGameState(undefined, next));
  }

  function move(index) {
    const next = playMove(match, index);
    if (next === match) return;
    setMatch(next);
    persist(next);
  }

  function restart(mode = match.mode) {
    const next = createMatch(mode, match.scores);
    setMatch(next);
    persist(next);
  }

  function changeMode(event) { restart(event.target.value); }

  return <div className="game-page ttt-page">
    <a className="skip-link" href="#main-content">Skip to game</a>
    <SiteHeader currentPath="/games/tic-tac-toe" />
    <main id="main-content" className="ttt-main">
      <header className="game-heading">
        <p className="game-kicker">NEONCORE / local arena</p>
        <h1>Tic Tac Toe</h1>
        <p>Take turns marking three in a row. Play locally or test yourself against the computer.</p>
      </header>
      <section className="ttt-layout" aria-label="Tic Tac Toe game">
        <div className="ttt-surface">
          <TicTacToeBoard board={match.board} onMove={move} disabled={outcome !== 'playing'} />
          <div className="ttt-score" aria-label="Scoreboard">
            <div><span className="ttt-mark ttt-mark--x" aria-hidden="true">X</span><span>X</span><strong aria-label="X wins">{match.scores.X}</strong></div>
            <div><span className="ttt-tie" aria-hidden="true">=</span><span>Draws</span><strong aria-label="Draws">{match.scores.draw}</strong></div>
            <div><span className="ttt-mark ttt-mark--o" aria-hidden="true">O</span><span>O</span><strong aria-label="O wins">{match.scores.O}</strong></div>
          </div>
          <p className="ttt-status" role="status" aria-live="polite">{statusFor(match)}</p>
        </div>
        <aside className="ttt-controls" aria-label="Game controls and rules">
          <label htmlFor="ttt-mode">Mode</label>
          <select id="ttt-mode" value={match.mode} onChange={changeMode}>
            <option value="local">Two players</option>
            <option value="computer">Vs computer</option>
          </select>
          <button className="ttt-reset" type="button" onClick={() => restart()}>New game</button>
          <details>
            <summary>How to play</summary>
            <p>X starts. Players take turns in an empty square. The first to make a horizontal, vertical, or diagonal line of three wins. If all nine squares fill with no line, the game is a draw.</p>
            <p>Against the computer, you play X and the computer plays O. The computer uses optimal play and cannot be beaten.</p>
          </details>
          {storageWarning && <p className="ttt-storage-warning" role="status">Browser storage is unavailable. Your current game still works, but changes may not survive refresh.</p>}
        </aside>
      </section>
    </main>
  </div>;
}
