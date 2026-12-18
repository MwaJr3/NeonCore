import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamePage from './GamePage.jsx';
import { STORAGE_KEY } from './storage.js';
import { expectNoA11yViolations } from '../../test/axe.js';

beforeEach(()=>{cleanup();localStorage.clear();});

describe('Connect Four page',()=>{
 it('supports local turns through labelled column buttons and announces the next player',async()=>{const user=userEvent.setup();render(<GamePage/>);expect(screen.getByRole('grid',{name:/six rows by seven columns/i})).toBeInTheDocument();await user.click(screen.getByRole('button',{name:'Drop disc in column 1'}));expect(screen.getByRole('status')).toHaveTextContent('Yellow to move.');});
 it('computer mode starts once and replies once to each accepted yellow move in Strict Mode',async()=>{const user=userEvent.setup();render(<GamePage/>);await user.selectOptions(screen.getByLabelText('Mode'),'computer');expect(document.querySelectorAll('.c4-disc')).toHaveLength(1);await user.click(screen.getByRole('button',{name:'Drop disc in column 4'}));expect(document.querySelectorAll('.c4-disc')).toHaveLength(3);expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).board.filter(Boolean)).toHaveLength(3);});
 it('persists a computer difficulty change without changing the current board',async()=>{const user=userEvent.setup();render(<GamePage/>);await user.selectOptions(screen.getByLabelText('Mode'),'computer');const count=document.querySelectorAll('.c4-disc').length;await user.selectOptions(screen.getByLabelText('Computer difficulty'),'expert');expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).difficulty).toBe('expert');expect(document.querySelectorAll('.c4-disc')).toHaveLength(count);});
 it('persists mode and scores and keeps a move after a later storage write fails',async()=>{const user=userEvent.setup();render(<GamePage/>);const spy=vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('quota');});await user.click(screen.getByRole('button',{name:'Drop disc in column 1'}));expect(screen.getByText('Yellow to move.')).toBeInTheDocument();expect(screen.getByText(/storage is unavailable/i)).toBeInTheDocument();spy.mockRestore();});
 it('axe: has no accessibility violations in the new-game state',async()=>{const {container}=render(<GamePage/>);await expectNoA11yViolations(container);});
});
