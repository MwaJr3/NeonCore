import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const routeHtml = readFileSync(resolve(process.cwd(), 'games/hangman/index.html'), 'utf8');
const entrySource = readFileSync(resolve(process.cwd(), 'src/games/hangman/main.jsx'), 'utf8');

describe('Hangman route entry', () => {
  it('loads its dedicated bootstrap and mounts only the Hangman page', () => {
    expect(routeHtml).toContain('src="/src/games/hangman/main.jsx"');
    expect(routeHtml).toContain('<title>Hangman — NEONCORE</title>');
    expect(entrySource).toContain("import GamePage from './GamePage.jsx'");
    expect(entrySource).toContain('<GamePage />');
    expect(entrySource).not.toContain("from '../../App.jsx'");
  });
});
