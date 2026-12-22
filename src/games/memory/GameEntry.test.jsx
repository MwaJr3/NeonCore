import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'games/memory/index.html'), 'utf8');

describe('Memory static entry', () => {
  it('has its own titled, language-declared route shell and feature bootstrap', () => {
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<title>Memory — NEONCORE</title>');
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('/src/games/memory/main.jsx');
  });
});
