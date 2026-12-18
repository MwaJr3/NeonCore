import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const routeHtml = readFileSync(resolve(process.cwd(), 'games/connect-four/index.html'), 'utf8');
const entrySource = readFileSync(resolve(process.cwd(), 'src/games/connect-four/main.jsx'), 'utf8');

describe('Connect Four route entry', () => {
  it('loads its dedicated bootstrap and mounts the Connect Four page', () => {
    expect(routeHtml).toContain('src="/src/games/connect-four/main.jsx"');
    expect(entrySource).toContain("import GamePage from './GamePage.jsx'");
    expect(entrySource).toContain('<GamePage />');
    expect(entrySource).not.toContain("from '../../App.jsx'");
  });
});
