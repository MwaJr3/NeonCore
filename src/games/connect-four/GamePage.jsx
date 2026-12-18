import { useState } from 'react';
import SiteHeader from '../../components/SiteHeader.jsx';
import { dropDisc, getOutcome, getNextPlayer, startMatch } from './game.js';
import { loadGameState, saveGameState } from './storage.js';
import ConnectFourBoard from './ConnectFourBoard.jsx';
import './connect-four.scss';

const fresh = () => startMatch('local', 'standard', { red: 0, yellow: 0, draw: 0 });
function announce(match) {
  const outcome = getOutcome(match.board);
  if (outcome === 'draw') return 'The game is a draw.';
  if (outcome === 'red' || outcome === 'yellow') return `${outcome === 'red' ? 'Red' : 'Yellow'} wins.`;
  return `${getNextPlayer(match.board) === 'red' ? 'Red' : 'Yellow'} to move.`;
}

export default function GamePage() {
  const [initial] = useState(() => loadGameState());
  const [match, setMatch] = useState(() => initial.state ? { board: initial.state.board, mode: initial.state.mode, difficulty: initial.state.difficulty, scores: initial.state.scores } : fresh());
  const [storageWarning, setStorageWarning] = useState(!initial.available);
  const [newCells, setNewCells] = useState([]);
  const outcome = getOutcome(match.board);

  function persist(next) {
    if (!saveGameState(undefined, next)) setStorageWarning(true);
  }
  function move(column) {
    const next = dropDisc(match, column);
    if (next === match) return;
    const changed = next.board.map((cell, index) => cell && cell !== match.board[index] ? index : -1).filter((index) => index >= 0);
    setNewCells(changed); setMatch(next); persist(next);
  }
  function restart(mode = match.mode, difficulty = match.difficulty) {
    const next = startMatch(mode, difficulty, match.scores); setNewCells(next.board.map((cell, i) => cell ? i : -1).filter((i) => i >= 0)); setMatch(next); persist(next);
  }
  function changeMode(event) { restart(event.target.value, match.difficulty); }
  function changeDifficulty(event) { const next={...match,difficulty:event.target.value}; setMatch(next); persist(next); }

  return <div className="game-page c4-page">
    <a className="skip-link" href="#main-content">Skip to game</a>
    <SiteHeader currentPath="/games/connect-four" />
    <main id="main-content" className="c4-main">
      <header className="game-heading"><p className="game-kicker">NEONCORE / local arena</p><h1>Connect Four</h1><p>Drop discs into the grid. First to connect four wins.</p></header>
      <section className="c4-layout" aria-label="Connect Four game">
        <div className="c4-arena">
          <ConnectFourBoard board={match.board} onDrop={move} newCells={newCells} disabled={outcome !== 'playing'} />
          <p className="c4-status" role="status" aria-live="polite">{announce(match)}</p>
        </div>
        <aside className="c4-controls" aria-label="Game controls and rules">
          <div className="c4-score" aria-label="Scoreboard">
            <div><span className="disc disc--red" aria-hidden="true"/> Red <strong>{match.scores.red}</strong></div>
            <div><span className="disc disc--yellow" aria-hidden="true"/> Yellow <strong>{match.scores.yellow}</strong></div>
            <div><span aria-hidden="true">=</span> Draws <strong>{match.scores.draw}</strong></div>
          </div>
          <label>Mode<select value={match.mode} onChange={changeMode}><option value="local">Two players</option><option value="computer">Vs computer</option></select></label>
          <label>Computer difficulty<select value={match.difficulty} onChange={changeDifficulty} disabled={match.mode !== 'computer'}><option value="casual">Casual</option><option value="standard">Standard</option><option value="expert">Expert</option></select></label>
          <button className="c4-action" type="button" onClick={() => restart()}>New round</button>
          <details><summary>How to play</summary><p>Red opens. Players alternate dropping discs into any column that is not full. Connect four horizontally, vertically, or diagonally to win. A full board without a line is a draw.</p><p>Against the computer, you play Yellow and the computer plays Red.</p></details>
          {storageWarning && <p className="storage-warning" role="status">Browser storage is unavailable. Your current game still works, but changes may not survive refresh.</p>}
        </aside>
      </section>
    </main>
  </div>;
}
