import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'access/index.html'), 'utf8');

describe('preserved /access contract', () => {
  it('retains both account forms, IDs, names, legal dialog, and privacy messaging', () => {
    for (const id of ['signup-form', 'login-form', 'callsign', 'signup-email', 'signup-password', 'confirm-password', 'terms', 'login-email', 'login-password', 'legal-dialog']) {
      expect(html).toContain(`id="${id}"`);
    }
    for (const name of ['callsign', 'email', 'password', 'confirm', 'terms']) expect(html).toContain(`name="${name}"`);
    expect(html).toMatch(/credentials are never sent/i);
    expect(html).toMatch(/no data transmitted/i);
    expect(html).toContain('/app.js');
    expect(html).toContain('/styles.css');
  });
});
