import { describe, expect, it } from 'vitest';
import { COLUMNS, ROWS, applyCompletedResult, applyMove, chooseComputerMove, createInitialBoard, dropDisc, getNextPlayer, getOutcome, getWinner, isDraw, startMatch } from './game.js';

function play(board, moves) { let b = board; for (const [c,p] of moves) b = applyMove(b,c,p); return b; }
function pattern(points, player='red') { const board=createInitialBoard(); for(const [row,col] of points) board[row*COLUMNS+col]=player; return board; }
const scores = { red: 0, yellow: 0, draw: 0 };

describe('Connect Four rules', () => {
  it('starts with a 7x6 empty board and Red to move', () => { const b=createInitialBoard(); expect(b).toHaveLength(ROWS*COLUMNS); expect(getNextPlayer(b)).toBe('red'); });
  it('drops discs to the lowest open row and rejects full/invalid columns', () => {
    let b=applyMove(createInitialBoard(),3,'red'); expect(b[38]).toBe('red'); expect(applyMove(b,2,'red')).toBe(b); b=applyMove(b,3,'yellow'); b=applyMove(b,2,'red'); expect(b[31]).toBe('yellow'); expect(applyMove(b,7,'yellow')).toBe(b); expect(applyMove(b,-1,'yellow')).toBe(b);
    for(let i=0;i<4;i++) b=applyMove(b,3,i%2?'red':'yellow'); expect(applyMove(b,3,'yellow')).toBe(b);
  });
  it('detects horizontal, vertical, and both diagonal wins for either player', () => {
    const shapes=[[[5,0],[5,1],[5,2],[5,3]],[[2,0],[3,0],[4,0],[5,0]],[[5,0],[4,1],[3,2],[2,3]],[[2,0],[3,1],[4,2],[5,3]]];
    for(const color of ['red','yellow']) for(const cells of shapes) expect(getWinner(pattern(cells,color))).toBe(color);
  });
  it('distinguishes active, won, and draw outcomes', () => {
    const win=pattern([[5,0],[5,1],[5,2],[5,3]]); expect(getOutcome(win)).toBe('red'); expect(isDraw(win)).toBe(false);
    const draw=Array.from({length:ROWS*COLUMNS},(_,i)=>((Math.floor(Math.floor(i/COLUMNS)/2)+i%COLUMNS)%2?'yellow':'red'));
    expect(isDraw(draw)).toBe(true); expect(getOutcome(draw)).toBe('draw');
    expect(getOutcome(createInitialBoard())).toBe('playing');
  });
  it('keeps input boards immutable and rejects a terminal move', () => { const b=createInitialBoard(); const n=applyMove(b,0,'red'); expect(b.every((x)=>x===null)).toBe(true); const won=pattern([[5,0],[5,1],[5,2],[5,3]]); expect(applyMove(won,4,'yellow')).toBe(won); expect(n).not.toBe(b); });
});

describe('Connect Four AI and match transitions', () => {
  it('chooses an immediate win and blocks an immediate loss at every difficulty', () => {
    const win=play(createInitialBoard(),[[0,'red'],[6,'yellow'],[1,'red'],[6,'yellow'],[2,'red'],[5,'yellow']]);
    const block=play(createInitialBoard(),[[0,'red'],[6,'yellow'],[1,'red'],[6,'yellow'],[2,'red']]);
    for(const d of ['casual','standard','expert']){ expect(chooseComputerMove(win,'red',d)).toBe(3); expect(chooseComputerMove(block,'yellow',d)).toBe(3); }
  });
  it('makes a single legal computer opening and a single response to a human move', () => {
    const start=startMatch('computer','casual',scores); expect(start.board.filter(Boolean)).toHaveLength(1); expect(start.board[38]).toBe('red');
    const next=dropDisc(start,3); expect(next.board.filter(Boolean)).toHaveLength(3); expect(next.scores).toEqual(scores); expect(dropDisc(next,7)).toBe(next);
  });
  it('increments the terminal score only once and preserves cumulative scores on restart', () => {
    let match=startMatch('local','standard',scores);
    const moves=[[0,'red'],[6,'yellow'],[1,'red'],[6,'yellow'],[2,'red'],[5,'yellow']];
    for(const [c] of moves) match=dropDisc(match,c);
    match=dropDisc(match,3); expect(getWinner(match.board)).toBe('red'); expect(match.scores.red).toBe(1); expect(dropDisc(match,4).scores.red).toBe(1);
    expect(startMatch('local','standard',match.scores).scores.red).toBe(1);
  });
  it('returns only a valid column for open positions', () => { const c=chooseComputerMove(createInitialBoard(),'red','standard'); expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(7); });

  it('uses injected unique match IDs and accepts a terminal score only once', () => {
    const ids = ['c4-one', 'c4-two'];
    let match = startMatch('local', 'standard', scores, () => ids.shift());
    expect(match.matchId).toBe('c4-one');
    expect(match.lastResult).toBeNull();
    for (const column of [0, 6, 1, 6, 2, 5, 3]) match = dropDisc(match, column);
    expect(match.lastResult).toEqual({ matchId: 'c4-one', outcome: 'red' });
    expect(match.scores.red).toBe(1);
    expect(applyCompletedResult(match, match.lastResult)).toBe(match);

    const next = startMatch('local', 'standard', match.scores, () => ids.shift());
    expect(next.matchId).toBe('c4-two');
    expect(applyCompletedResult(next, { matchId: 'c4-one', outcome: 'red' })).toBe(next);
    const repeatedId = () => 'c4-repeat-review';
    const repeatedFirst = startMatch('local', 'standard', scores, repeatedId);
    const repeatedNext = startMatch('local', 'standard', scores, repeatedId);
    expect(repeatedNext.matchId).not.toBe(repeatedFirst.matchId);
    expect(applyCompletedResult(repeatedNext, { matchId: repeatedFirst.matchId, outcome: 'red' })).toBe(repeatedNext);
    expect(() => startMatch('local', 'standard', scores, () => '  ')).toThrow(RangeError);
  });
});
