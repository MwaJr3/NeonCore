export default function TicTacToeBoard({ board, onMove, disabled = false }) {
  return <div className="ttt-board" role="group" aria-label="Tic Tac Toe board">
    {board.map((mark, index) => {
      const row = Math.floor(index / 3) + 1;
      const column = index % 3 + 1;
      const name = mark ?? 'empty';
      return <button
        className={`ttt-cell${mark ? ` ttt-cell--filled ttt-cell--${mark.toLowerCase()}` : ''}`}
        type="button"
        key={index}
        onClick={() => onMove(index)}
        disabled={disabled || mark !== null}
        aria-label={`Row ${row}, column ${column}: ${name}`}
      >{mark && <span aria-hidden="true">{mark}</span>}</button>;
    })}
  </div>;
}
