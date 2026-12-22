import assert from 'node:assert/strict';
import { access, readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const dist = resolve(new URL('../dist/', import.meta.url).pathname);
const routes = [
  { path: '/', entry: 'index.html', title: 'NEONCORE Arcade', shell: 'id="root"' },
  { path: '/games/connect-four', entry: 'games/connect-four/index.html', title: 'Connect Four — NEONCORE', shell: 'id="root"' },
  { path: '/games/tic-tac-toe', entry: 'games/tic-tac-toe/index.html', title: 'Tic Tac Toe — NEONCORE', shell: 'id="root"' },
  { path: '/games/hangman', entry: 'games/hangman/index.html', title: 'Hangman — NEONCORE', shell: 'id="root"' },
  { path: '/games/memory', entry: 'games/memory/index.html', title: 'Memory — NEONCORE', shell: 'id="root"' },
  { path: '/games/rock-paper-scissors', entry: 'games/rock-paper-scissors/index.html', title: 'Rock, Paper, Scissors — NEONCORE', shell: 'id="root"' },
  { path: '/access', entry: 'access/index.html', title: 'Join the Nexus — NEONCORE', shell: 'id="signup-form"' },
];
const runtimeAssets = [
  '/assets/images/logo.svg',
  '/assets/images/icon-eye.svg',
  '/assets/images/icon-eye-off.svg',
  '/assets/images/pattern-backdrop.svg',
  '/assets/images/favicon-32x32.png',
];

for (const route of routes) await access(resolve(dist, route.entry));

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url || '/', 'http://static.local').pathname);
    let file = resolve(dist, `.${pathname}`);
    if (file !== dist && !file.startsWith(`${dist}${sep}`)) { response.writeHead(403).end(); return; }
    try {
      const info = await stat(file);
      if (info.isDirectory()) file = resolve(file, 'index.html');
    } catch {
      if (!extname(file)) file = resolve(file, 'index.html');
    }
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
});
await new Promise((listen) => server.listen(0, '127.0.0.1', listen));
const address = server.address();
assert.ok(address && typeof address === 'object', 'strict static server must be listening');
const origin = `http://127.0.0.1:${address.port}`;
const checkedAssets = new Set();
const entryScripts = new Set();

async function assertLocalAsset(tag, pageUrl) {
  const reference = tag.match(/\b(?:src|href)="([^"]+)"/i)?.[1];
  if (!reference) return;
  if (reference.startsWith('data:')) return;

  const assetUrl = new URL(reference, pageUrl);
  assert.equal(assetUrl.origin, origin, `expected a local page asset, got ${assetUrl.href}`);
  if (checkedAssets.has(assetUrl.href)) return;

  const response = await fetch(assetUrl);
  assert.equal(response.status, 200, `asset failed: ${assetUrl.pathname} (${response.status})`);
  checkedAssets.add(assetUrl.href);
  if (/^<script\b/i.test(tag)) entryScripts.add(assetUrl.pathname);
}

try {
  for (const route of routes) {
    const paths = route.path === '/' ? ['/'] : [route.path, `${route.path}/`];
    for (const path of paths) {
      const pageUrl = new URL(path, origin);
      const response = await fetch(pageUrl);
      assert.equal(response.status, 200, `route failed: ${path} (${response.status})`);

      const html = await response.text();
      assert.match(html, new RegExp(`<title>${route.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<\\/title>`), `wrong page title at ${path}`);
      assert.ok(html.includes(route.shell), `expected page shell missing at ${path}`);

      const tags = html.match(/<(?:script|link|img)\b[^>]*>/gi) || [];
      for (const tag of tags) await assertLocalAsset(tag, pageUrl);
    }
  }

  for (const path of runtimeAssets) {
    const response = await fetch(new URL(path, origin));
    assert.equal(response.status, 200, `runtime asset failed: ${path} (${response.status})`);
    checkedAssets.add(new URL(path, origin).href);
  }

  assert.equal(entryScripts.size, routes.length, 'each route must load its own entry script');
  const unknown = await fetch(new URL('/not-a-real-neoncore-route', origin));
  assert.equal(unknown.status, 404, 'unknown paths must not fall back to the lobby');
  console.log(`Verified ${routes.length} static-output routes (including trailing-slash variants), ${checkedAssets.size} local assets, and unknown-route 404.`);
} finally {
  await new Promise((close) => server.close(close));
}
