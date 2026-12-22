import { describe, expect, it } from 'vitest';
import { applyCompletedResult, createInitialBoard, createMatch, getOutcome, getWinner, playMove, chooseComputerMove } from './game.js';

const zeroScores = { X: 0, O: 0, draw: 0 };
const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function boardWith(line, mark) { const board=createInitialBoard(); for (const index of line) board[index]=mark; return board; }
function put(board, index, mark) { const next=board.slice(); next[index]=mark; return next; }
function humanCanForceWin(board) {
  const outcome=getOutcome(board);
  if (outcome !== 'playing') return outcome === 'X';
  for (let index=0;index<9;index++) {
    if (board[index] !== null) continue;
    const afterX=put(board,index,'X');
    const afterXOutcome=getOutcome(afterX);
    if (afterXOutcome === 'X') return true;
    if (afterXOutcome !== 'playing') continue;
    const reply=chooseComputerMove(afterX);
    if (reply < 0 || humanCanForceWin(put(afterX,reply,'O'))) return true;
  }
  return false;
}

describe('Tic Tac Toe rules and match transitions', () => {
  it('starts empty with X, rejects occupied and out-of-range moves, and keeps boards immutable', () => {
    const match=createMatch('local',zeroScores);
    expect(match.board).toEqual(Array(9).fill(null));
    const next=playMove(match,0);
    expect(next.board[0]).toBe('X');
    expect(match.board).toEqual(Array(9).fill(null));
    expect(playMove(next,0)).toBe(next);
    expect(playMove(next,-1)).toBe(next);
    expect(playMove(next,9)).toBe(next);
  });

  it('detects each of eight wins for X and O', () => {
    for (const line of lines) for (const mark of ['X','O']) expect(getWinner(boardWith(line,mark))).toBe(mark);
    expect(getWinner(createInitialBoard())).toBe(null);
  });

  it('derives a full-board draw and rejects play after a terminal result', () => {
    let match=createMatch('local',zeroScores);
    for (const index of [0,1,2,4,3,5,7,6,8]) match=playMove(match,index);
    expect(getOutcome(match.board)).toBe('draw');
    expect(match.scores.draw).toBe(1);
    expect(playMove(match,0)).toBe(match);
  });

  it('records a local win once and preserves scores when starting another match', () => {
    let match=createMatch('local',zeroScores);
    for (const index of [0,3,1,4,2]) match=playMove(match,index);
    expect(getOutcome(match.board)).toBe('X');
    expect(match.scores.X).toBe(1);
    expect(playMove(match,5)).toBe(match);
    expect(match.scores.X).toBe(1);
    expect(createMatch('local',match.scores).scores.X).toBe(1);
  });

  it('plays at most one O response to an accepted X move in computer mode', () => {
    const start=createMatch('computer',zeroScores);
    const next=playMove(start,0);
    expect(next.board.filter(Boolean)).toHaveLength(2);
    expect(next.board[0]).toBe('X');
    expect(next.board.filter((cell)=>cell==='O')).toHaveLength(1);
    expect(playMove(start,0).board.filter(Boolean)).toHaveLength(2);
  });

  it('takes a forced O win, blocks an immediate X win, and selects a drawing move', () => {
    const win=['O','O',null,'X','X',null,'X',null,null];
    const block=['X','X',null,'O',null,null,'X',null,'O'];
    const draw=['X',null,'X','X','O','O','O','X',null];
    expect(chooseComputerMove(win)).toBe(2);
    expect(chooseComputerMove(block)).toBe(2);
    const drawMove=chooseComputerMove(draw);
    expect(drawMove).toBe(1);
    const afterO=put(draw,drawMove,'O');
    expect(getOutcome(afterO)).toBe('playing');
    expect(getOutcome(put(afterO,8,'X'))).toBe('draw');
  });

  it('returns no move for terminal or full boards', () => {
    const won=boardWith([0,1,2],'X');
    const draw=['X','O','X','X','O','O','O','X','X'];
    expect(chooseComputerMove(won)).toBe(-1);
    expect(chooseComputerMove(draw)).toBe(-1);
  });

  it('rejects impossible parity and dual-winner boards as match inputs',()=>{
    const base=createMatch('local',zeroScores);
    const parity=Array(9).fill(null);parity[0]='O';
    const invalidParity={...base,board:parity};
    const dual=Array(9).fill(null);for(const i of [0,1,2,6])dual[i]='X';for(const i of [3,4,5])dual[i]='O';
    const impossible={...base,board:dual};
    expect(playMove(invalidParity,1)).toBe(invalidParity);
    expect(playMove(impossible,7)).toBe(impossible);
    expect(chooseComputerMove(dual)).toBe(-1);
  });

  it('never loses when every legal human continuation is explored', () => {
    expect(humanCanForceWin(createInitialBoard())).toBe(false);
  });

  it('uses injected unique match IDs and accepts a terminal score only once', () => {
    const ids = ['ttt-one', 'ttt-two'];
    let match = createMatch('local', zeroScores, () => ids.shift());
    expect(match.matchId).toBe('ttt-one');
    expect(match.lastResult).toBeNull();
    for (const index of [0, 3, 1, 4, 2]) match = playMove(match, index);
    expect(match.lastResult).toEqual({ matchId: 'ttt-one', outcome: 'X' });
    expect(match.scores.X).toBe(1);
    expect(applyCompletedResult(match, match.lastResult)).toBe(match);

    const next = createMatch('local', match.scores, () => ids.shift());
    expect(next.matchId).toBe('ttt-two');
    expect(applyCompletedResult(next, { matchId: 'ttt-one', outcome: 'X' })).toBe(next);
    const repeatedId = () => 'ttt-repeat-review';
    const repeatedFirst = createMatch('local', zeroScores, repeatedId);
    const repeatedNext = createMatch('local', zeroScores, repeatedId);
    expect(repeatedNext.matchId).not.toBe(repeatedFirst.matchId);
    expect(applyCompletedResult(repeatedNext, { matchId: repeatedFirst.matchId, outcome: 'X' })).toBe(repeatedNext);
    expect(() => createMatch('local', zeroScores, () => '')).toThrow(RangeError);
  });
});
