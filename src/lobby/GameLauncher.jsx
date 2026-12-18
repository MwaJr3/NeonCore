export default function GameLauncher({ href, number, title, summary }) {
  return <a className="game-launcher" href={href}>
    <span className="game-launcher__number">{number}</span>
    <span className="game-launcher__copy"><strong>{title}</strong><span>{summary}</span></span>
    <span className="game-launcher__arrow" aria-hidden="true">→</span>
  </a>;
}
