import { COLUMNS, ROWS } from './game.js';

export default function ConnectFourBoard({ board, onDrop, newCells = [], disabled = false }) {
  const fresh = new Set(newCells);
  return <div className="c4-board-wrap">
    <div className="c4-drop-row" aria-label="Choose a column">
      {Array.from({ length: COLUMNS }, (_, column) => <button type="button" key={column} className="c4-drop" onClick={() => onDrop(column)} disabled={disabled || board[column] !== null} aria-label={`Drop disc in column ${column + 1}`}>
        <span aria-hidden="true">↓</span><span className="sr-only">Drop in column {column + 1}</span>
      </button>)}
    </div>
    <div className="c4-board" role="grid" aria-label="Connect Four board, six rows by seven columns">
      {Array.from({ length: ROWS }, (_, row) => <div className="c4-row" role="row" key={row}>
        {Array.from({ length: COLUMNS }, (_, column) => {
          const index = row * COLUMNS + column; const value = board[index];
          const name = value ? `${value} disc` : 'empty';
          return <div role="gridcell" key={column} aria-label={`Row ${row + 1}, column ${column + 1}: ${name}`} aria-selected={Boolean(value)} className="c4-cell">
            {value && <span className={`c4-disc c4-disc--${value}${fresh.has(index) ? ' c4-disc--new' : ''}`} aria-hidden="true" />}
          </div>;
        })}
      </div>)}
    </div>
  </div>;
}
