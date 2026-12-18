import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamePage from './GamePage.jsx';
import { STORAGE_KEY } from './storage.js';
import { expectNoA11yViolations } from '../../test/axe.js';

beforeEach(()=>{cleanup();localStorage.clear();});
async function clickCell(user,index){const row=Math.floor(index/3)+1;const column=(index%3)+1;await user.click(screen.getByRole('button',{name:`Row ${row}, column ${column}: empty`}));}

describe('Tic Tac Toe page',()=>{
  it('supports local alternating turns with labelled native buttons and live status',async()=>{
    const user=userEvent.setup();render(<GamePage/>);
    expect(screen.getByRole('heading',{level:1,name:'Tic Tac Toe'})).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('X to move');
    await clickCell(user,0);
    expect(screen.getByRole('button',{name:'Row 1, column 1: X'})).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('O to move');
    await clickCell(user,4);
    expect(screen.getByRole('button',{name:'Row 2, column 2: O'})).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('X to move');
  });

  it('applies one O response per X move under React Strict Mode',async()=>{
    const user=userEvent.setup();render(<StrictMode><GamePage/></StrictMode>);
    await user.selectOptions(screen.getByLabelText('Mode'),'computer');
    await clickCell(user,0);
    expect(document.querySelectorAll('.ttt-cell--filled')).toHaveLength(2);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).board.filter(Boolean)).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent('Your turn');
  });

  it('preserves cumulative scores when switching modes and starting a new board',async()=>{
    const user=userEvent.setup();render(<GamePage/>);
    for(const index of [0,3,1,4,2]) await clickCell(user,index);
    expect(screen.getByRole('status')).toHaveTextContent('X wins');
    expect(screen.getByLabelText('X wins')).toHaveTextContent('1');
    await user.selectOptions(screen.getByLabelText('Mode'),'computer');
    expect(document.querySelectorAll('.ttt-cell--filled')).toHaveLength(0);
    expect(screen.getByLabelText('X wins')).toHaveTextContent('1');
  });

  it('restores a saved in-progress board after remount',async()=>{
    const user=userEvent.setup();const first=render(<GamePage/>);
    await clickCell(user,0);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).board[0]).toBe('X');
    first.unmount();render(<GamePage/>);
    expect(screen.getByRole('button',{name:'Row 1, column 1: X'})).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('O to move');
  });

  it('keeps accepted play usable and warns when a later write fails',async()=>{
    const user=userEvent.setup();render(<GamePage/>);
    const spy=vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('quota');});
    await clickCell(user,0);
    expect(screen.getByText('O to move.')).toBeInTheDocument();
    expect(screen.getByText(/changes may not survive refresh/i)).toBeInTheDocument();
    spy.mockRestore();
  });

  it('supports keyboard activation of an empty square',async()=>{
    const user=userEvent.setup();render(<GamePage/>);
    const cell=screen.getByRole('button',{name:'Row 1, column 1: empty'});cell.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('O to move');
  });

  it('axe: has no violations in the new-game state',async()=>{const {container}=render(<GamePage/>);await expectNoA11yViolations(container);});
  it('axe: has no violations in an active state',async()=>{const user=userEvent.setup();const {container}=render(<GamePage/>);await clickCell(user,0);await expectNoA11yViolations(container);});
  it('axe: has no violations in a win state',async()=>{const user=userEvent.setup();const {container}=render(<GamePage/>);for(const index of [0,3,1,4,2])await clickCell(user,index);await expectNoA11yViolations(container);});
});
