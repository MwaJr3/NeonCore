import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const root = process.cwd();
const routeEntries = new Map([
  ['/games/connect-four', '/games/connect-four/index.html'],
  ['/games/tic-tac-toe', '/games/tic-tac-toe/index.html'],
  ['/games/hangman', '/games/hangman/index.html'],
  ['/games/memory', '/games/memory/index.html'],
  ['/games/rock-paper-scissors', '/games/rock-paper-scissors/index.html'],
  ['/access', '/access/index.html'],
]);

function routeEntryAliases() {
  const rewrite = (server) => {
    server.middlewares.use((request, _response, next) => {
      const requestUrl = new URL(request.url || '/', 'http://vite.local');
      const route = requestUrl.pathname.replace(/\/$/, '') || '/';
      const entry = routeEntries.get(route);
      if (entry) request.url = `${entry}${requestUrl.search}`;
      next();
    });
  };

  return {
    name: 'neoncore-route-entry-aliases',
    configureServer: rewrite,
    configurePreviewServer: rewrite,
  };
}

export default defineConfig({
  plugins: [routeEntryAliases(), react()],
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        lobby: resolve(root, 'index.html'),
        access: resolve(root, 'access/index.html'),
        connectFour: resolve(root, 'games/connect-four/index.html'),
        ticTacToe: resolve(root, 'games/tic-tac-toe/index.html'),
        hangman: resolve(root, 'games/hangman/index.html'),
        memory: resolve(root, 'games/memory/index.html'),
        rockPaperScissors: resolve(root, 'games/rock-paper-scissors/index.html'),
      },
    },
  },
  server: { host: '0.0.0.0', port: 3000, strictPort: true },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
});
