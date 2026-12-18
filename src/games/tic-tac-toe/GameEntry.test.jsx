import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const routeHtml = readFileSync(resolve(process.cwd(), 'games/tic-tac-toe/index.html'), 'utf8');
const entrySource = readFileSync(resolve(process.cwd(), 'src/games/tic-tac-toe/main.jsx'), 'utf8');

describe('Tic Tac Toe route entry',()=>{
  it('loads its dedicated bootstrap and mounts the Tic Tac Toe page',()=>{
    expect(routeHtml).toContain('src="/src/games/tic-tac-toe/main.jsx"');
    expect(entrySource).toContain("import GamePage from './GamePage.jsx'");
    expect(entrySource).toContain('<GamePage />');
    expect(entrySource).not.toContain("from '../../App.jsx'");
  });
});
