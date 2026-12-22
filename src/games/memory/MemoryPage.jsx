import { useEffect, useRef, useState } from 'react';
import SiteHeader from '../../components/SiteHeader.jsx';
import { DEFAULT_CONFIG, createGame, getResultText, resolveMismatch, selectTile } from './game.js';
import './memory.scss';

function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
function playerLabel(index) { return `Player ${index + 1}`; }

export default function MemoryPage() {
  const [setup, setSetup] = useState({ ...DEFAULT_CONFIG });
  const [game, setGame] = useState(null);
  const [announcement, setAnnouncement] = useState('Choose a setup, then start a match.');
  const [timerStartedAt, setTimerStartedAt] = useState(null);
  const [clock, setClock] = useState(Date.now());
  const gameRef = useRef(null);
  const firstTileRef = useRef(null);
  gameRef.current = game;

  useEffect(() => {
    if (!game || game.phase !== 'mismatch') return undefined;
    const pending = game;
    const timer = window.setTimeout(() => {
      if (gameRef.current !== pending) return;
      const next = resolveMismatch(pending, pending.mismatchToken);
      if (next === pending) return;
      setGame(next);
      setAnnouncement(game.config.mode === 'hot-seat'
        ? `${playerLabel(next.activePlayerIndex)}'s turn. Choose a pair.`
        : 'The cards are hidden. Choose another pair.');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [game]);

  useEffect(() => {
    if (!game || timerStartedAt === null || game.config.mode !== 'solo' || game.phase === 'complete') return undefined;
    const interval = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [game, timerStartedAt]);

  function updateSetup(key, value) { setSetup((current) => ({ ...current, [key]: value })); }

  function begin(config = setup) {
    const next = createGame(config, Math.random);
    setGame(next);
    setTimerStartedAt(null);
    setClock(Date.now());
    setAnnouncement('Match started. Player 1 goes first. Choose a tile.');
  }

  function chooseTile(tileId) {
    if (!game || game.phase !== 'playing') return;
    const now = Date.now();
    const next = selectTile(game, tileId);
    if (next === game) return;
    if (game.config.mode === 'solo' && timerStartedAt === null) setTimerStartedAt(now);
    setGame(next);
    if (next.phase === 'complete') {
      setClock(now);
      setAnnouncement(getResultText(next));
    } else if (next.phase === 'mismatch') {
      setAnnouncement(`No match. The two tiles will turn over in 700 milliseconds${next.config.mode === 'hot-seat' ? `; then ${playerLabel((next.activePlayerIndex + 1) % next.config.playerCount)} plays` : ''}.`);
    } else if (next.matchedTileIds.length > game.matchedTileIds.length) {
      setAnnouncement(`Pair found. ${playerLabel(next.activePlayerIndex)} keeps the turn.`);
    } else {
      setAnnouncement(`${playerLabel(next.activePlayerIndex)} revealed a tile. Choose one more.`);
    }
  }

  function backToSetup() {
    setGame(null);
    setTimerStartedAt(null);
    setClock(Date.now());
    setAnnouncement('Setup ready. Choose a new match configuration.');
  }

  const elapsed = timerStartedAt === null ? 0 : Math.max(0, clock - timerStartedAt);

  return <div className="game-page memory-page">
    <a className="skip-link" href="#main-content">Skip to game</a>
    <SiteHeader currentPath="/games/memory" />
    <main id="main-content" className="memory-main">
      <header className="memory-heading">
        <p className="game-kicker">NEONCORE / pattern lab</p>
        <h1>Memory</h1>
        <p>Find every pair. Match a pair to keep your turn.</p>
      </header>

      {!game ? <section className="memory-panel memory-setup" aria-labelledby="memory-setup-title">
        <div className="memory-panel__heading"><p className="memory-kicker">Configure session</p><h2 id="memory-setup-title">Choose your setup</h2></div>
        <fieldset className="memory-options">
          <legend>Players</legend>
          <label><input type="radio" name="memory-mode" value="solo" checked={setup.mode === 'solo'} onChange={() => updateSetup('mode', 'solo')} /> Solo</label>
          <label><input type="radio" name="memory-mode" value="hot-seat" checked={setup.mode === 'hot-seat'} onChange={() => updateSetup('mode', 'hot-seat')} /> Local hot-seat</label>
        </fieldset>
        {setup.mode === 'hot-seat' && <label className="memory-field" htmlFor="memory-player-count">Number of players
          <select id="memory-player-count" value={setup.playerCount} onChange={(event) => updateSetup('playerCount', Number(event.target.value))}>
            {[2, 3, 4].map((count) => <option value={count} key={count}>{count} players</option>)}
          </select>
        </label>}
        <fieldset className="memory-options">
          <legend>Tile theme</legend>
          <label><input type="radio" name="memory-theme" value="numbers" checked={setup.theme === 'numbers'} onChange={() => updateSetup('theme', 'numbers')} /> Numbers</label>
          <label><input type="radio" name="memory-theme" value="icons" checked={setup.theme === 'icons'} onChange={() => updateSetup('theme', 'icons')} /> Icons</label>
        </fieldset>
        <fieldset className="memory-options">
          <legend>Board size</legend>
          <label><input type="radio" name="memory-size" value="4" checked={setup.boardSize === 4} onChange={() => updateSetup('boardSize', 4)} /> 4 × 4 <span>(8 pairs)</span></label>
          <label><input type="radio" name="memory-size" value="6" checked={setup.boardSize === 6} onChange={() => updateSetup('boardSize', 6)} /> 6 × 6 <span>(18 pairs)</span></label>
        </fieldset>
        <button className="memory-primary" type="button" onClick={() => begin()}>Start match</button>
        <p className="memory-note">Local play only. This session is not saved after refresh.</p>
      </section> : <>
        <section className="memory-panel memory-game" aria-label="Memory game">
          <div className="memory-game__topline">
            <div><p className="memory-kicker">{game.config.mode === 'solo' ? 'Solo session' : `${game.config.playerCount}-player hot-seat`}</p><h2>{game.config.boardSize} × {game.config.boardSize} board</h2></div>
            <button className="memory-secondary" type="button" onClick={backToSetup}>Back to setup</button>
          </div>
          <div className="memory-scoreboard" aria-label="Pair scoreboard">
            {game.pairsByPlayer.map((pairs, index) => <div className={`memory-score${index === game.activePlayerIndex && game.phase !== 'complete' ? ' is-active' : ''}`} key={index} aria-current={index === game.activePlayerIndex && game.phase !== 'complete' ? 'true' : undefined}>
              <span>{playerLabel(index)}</span><strong>{pairs}<span className="sr-only"> pairs</span></strong>
            </div>)}
          </div>
          <p className="memory-status" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
          {game.config.mode === 'solo' && <div className="memory-metrics" aria-label="Session metrics"><span>Attempts <strong>{game.attempts}</strong></span><span>Time <strong>{formatTime(elapsed)}</strong></span></div>}
          <div className={`memory-board memory-board--${game.config.boardSize}`} aria-label={`Tile board, ${game.config.boardSize} rows by ${game.config.boardSize} columns`}>
            {game.tiles.map((tile, index) => {
              const row = Math.floor(index / game.config.boardSize) + 1;
              const column = (index % game.config.boardSize) + 1;
              const matched = game.matchedTileIds.includes(tile.id);
              const faceUp = matched || game.faceUpTileIds.includes(tile.id);
              const label = matched ? `Tile row ${row}, column ${column}: matched ${tile.face}` : faceUp ? `Tile row ${row}, column ${column}: revealed ${tile.face}` : `Tile row ${row}, column ${column}: hidden`;
              return <button
                ref={index === 0 ? firstTileRef : undefined}
                className={`memory-tile${faceUp ? ' is-revealed' : ''}${matched ? ' is-matched' : ''}`}
                type="button"
                key={tile.id}
                aria-label={label}
                aria-pressed={faceUp}
                disabled={game.phase !== 'playing' || matched || faceUp}
                onClick={() => chooseTile(tile.id)}
              >{faceUp ? tile.face : <span aria-hidden="true">+</span>}</button>;
            })}
          </div>
          {game.phase === 'mismatch' && <p className="memory-lock-note">Wait for the two tiles to turn over.</p>}
        </section>
        {game.phase === 'complete' && <section className="memory-panel memory-results" aria-labelledby="memory-results-title">
          <p className="memory-kicker">Session complete</p><h2 id="memory-results-title">{getResultText(game)}</h2>
          {game.config.mode === 'solo' && <p>{game.attempts} attempts · {formatTime(elapsed)}</p>}
          {game.config.mode === 'hot-seat' && <p>{game.pairsByPlayer.map((pairs, index) => `${playerLabel(index)}: ${pairs} pairs`).join(' · ')}</p>}
          <div className="memory-result-actions"><button className="memory-primary" type="button" onClick={() => begin(game.config)}>Play again</button><button className="memory-secondary" type="button" onClick={backToSetup}>Back to setup</button></div>
        </section>}
      </>}
    </main>
  </div>;
}
