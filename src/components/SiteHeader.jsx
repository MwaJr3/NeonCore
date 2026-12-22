import './SiteHeader.scss';

const links = [
  { href: '/', label: 'Arcade' },
  { href: '/games/connect-four', label: 'Connect Four' },
  { href: '/games/tic-tac-toe', label: 'Tic Tac Toe' },
  { href: '/games/hangman', label: 'Hangman' },
  { href: '/games/memory', label: 'Memory' },
  { href: '/games/rock-paper-scissors', label: 'Rock, Paper, Scissors' },
  { href: '/access', label: 'Access' },
];

export default function SiteHeader({ currentPath = '/' }) {
  const normalized = currentPath.replace(/\/$/, '') || '/';
  return <header className="site-nav">
    <a className="site-nav__brand" href="/" aria-label="NEONCORE Arcade home">
      <img src="/assets/images/logo.svg" width="169" height="32" alt="NEONCORE" />
    </a>
    <nav aria-label="Main navigation">
      {links.map(({ href, label }) => {
        const path = href.replace(/\/$/, '') || '/';
        return <a key={href} href={href} aria-current={normalized === path ? 'page' : undefined}>{label}</a>;
      })}
    </nav>
  </header>;
}
