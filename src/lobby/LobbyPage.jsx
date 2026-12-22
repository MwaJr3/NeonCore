import SiteHeader from '../components/SiteHeader.jsx';
import GameLauncher from './GameLauncher.jsx';
import './lobby.scss';

const games = [
  { href: '/games/connect-four', number: '01', title: 'Connect Four', summary: 'Line up four. Challenge a friend or a tactical CPU.' },
  { href: '/games/tic-tac-toe', number: '02', title: 'Tic Tac Toe', summary: 'A compact three-in-a-row duel against a friend or optimal AI.' },
  { href: '/games/hangman', number: '03', title: 'Hangman', summary: 'Choose a category and uncover the hidden word.' },
  { href: '/games/memory', number: '04', title: 'Memory', summary: 'Find the pairs solo or pass the board around for local hot-seat play.' },
  { href: '/games/rock-paper-scissors', number: '05', title: 'Rock, Paper, Scissors', summary: 'Challenge the computer with classic rules or Lizard, Spock.' },
];

export default function LobbyPage() {
  return <div className="lobby-page">
    <a className="skip-link" href="#main-content">Skip to games</a>
    <SiteHeader currentPath="/" />
    <main id="main-content" className="lobby-main">
      <section className="lobby-intro" aria-labelledby="lobby-title">
        <p className="lobby-kicker">Local arcade / operator ready</p>
        <h1 id="lobby-title"><span aria-hidden="true">//</span> Choose your game</h1>
        <p>Five quick games. Play locally, on your terms.</p>
      </section>
      <section className="game-launchers" aria-label="Available games">
        {games.map((game) => <GameLauncher {...game} key={game.href} />)}
      </section>
      <p className="lobby-account">Need your operator console? <a href="/access">Sign up or log in</a></p>
      <p className="lobby-local-note">Local play only · No account required</p>
    </main>
  </div>;
}
