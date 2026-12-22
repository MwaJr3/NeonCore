# NEONCORE Game Hub — Architecture & Design

## Product shape

NEONCORE is a client-only arcade with a lobby at `/`, five locally playable games, and the preserved sign-up/login prototype at `/access`. The seven public routes are separate static entries using ordinary anchors. Game progress and scores stay in the browser; account data is neither transmitted nor persisted.

## Shared design system

The supplied NEONCORE identity, logo, fonts, and account styling remain intact. The shared shell uses a dark terminal palette, monospaced interface copy, Orbitron display type, visible lime focus, semantic headings, a skip link, and consistent navigation. `/access` retains its existing design and behavior.

Each game keeps its own visual surface within that shell. Connect Four uses a violet arena and red/yellow discs. Tic Tac Toe uses the approved teal/cyan/gold board. Hangman uses a blue-violet panel, bright blue controls, word tiles, a text-based remaining-error status, and a locally drawn gallows. Memory follows the supplied setup, board, scoreboard, and completion references; RPS follows the supplied navy/blue panel and circular action-control reference. The lobby uses compact launch cards and does not invent player counts or social proof. Layouts start at 320 CSS pixels and respect reduced-motion preferences.

## Routes and source layout

Vite builds seven physical HTML entries. Root-safe URLs keep styles, scripts, fonts, and images working when a nested route is opened directly.

| Public path | Entry and page |
| --- | --- |
| `/` | `index.html` → `src/main.jsx` → `src/App.jsx` → lobby |
| `/games/connect-four` | `games/connect-four/index.html` → `src/games/connect-four/main.jsx` |
| `/games/tic-tac-toe` | `games/tic-tac-toe/index.html` → `src/games/tic-tac-toe/main.jsx` |
| `/games/hangman` | `games/hangman/index.html` → `src/games/hangman/main.jsx` |
| `/games/memory` | `games/memory/index.html` → `src/games/memory/main.jsx` |
| `/games/rock-paper-scissors` | `games/rock-paper-scissors/index.html` → `src/games/rock-paper-scissors/main.jsx` |
| `/access` | `access/index.html` serves the preserved account page and existing assets |

`src/components/` contains shared navigation. `src/styles/` owns global tokens and base styles. Each game folder owns its React page, UI components, pure rules, validated storage adapter where specified, tests, and Sass. Memory owns no persistence adapter. Hangman owns its local dictionaries. `src/lobby/` contains the five launchers and lobby. `scripts/smoke-routes.mjs` checks all seven titled entries and strict built-output routing. `spec/` and `tasks/` retain the approved specifications and implementation gates.

## Runtime and build

React 19 and React DOM render the lobby and games. Vite 6 and the React plugin provide development and a static multipage build. Sass compiles global and feature-local styles. The account page keeps its native JavaScript modules. Game rules and storage adapters use plain JavaScript with no game framework or server dependency.

Node 22 is pinned with `.nvmrc` and `engines.node: ">=22 <23"`. The package manager is pinned to `npm@10.9.9`; exact dependency versions are recorded in `package-lock.json`. `npm test` runs the existing validation suite through Node and then Vitest. Vitest is restricted to `src/**/*.test.{js,jsx}`. `npm run test:a11y` runs the `axe:` cases. `npm run build` produces `dist/`, and `npm run verify:routes` verifies the seven physical route entries with no SPA fallback for unknown paths.

## State and persistence

Connect Four uses `neoncore.connect-four.v2` with schema version 2; Tic Tac Toe uses `neoncore.tic-tac-toe.v2` with schema version 2. Both persist validated board/mode/settings, scores, the current `matchId`, and a terminal `lastResult` identity in one record. The approved loader validates V2 first; if it is absent, it validates the known V1 record and migrates legal state with a new match ID. Existing terminal scores are preserved, never replayed. The V1 snapshot is retained until the V2 write succeeds.

Hangman stores only version, category, word, unique uppercase guesses, and pause state at `neoncore.hangman.v1`; the revealed pattern, error count, and outcome are derived. Memory is session-only and resets to default setup after refresh. RPS stores version, variant, cumulative wins/losses/draws, and the completed round at `neoncore.rps.v1`; its active round ID is transient and is recreated on the next explicit player choice after refresh.

Storage access is guarded and records are validated before restoration. Corrupt or unsupported data and failed reads/writes recover with nonblocking warnings; later successful writes or clears remove stale warnings. Failed writes do not undo a legal move or block play. Hangman attempts to clear its save when the player discards a match; failed removal does not block navigation and announces that the saved match could reappear after refresh. Game actions and computer turns do not run from mount effects, preventing duplicate moves or scores under React Strict Mode.

## Verification and boundaries

The test suite covers pure game rules, tactical and optimal AI behavior, Memory shuffle/timer/turn rules, RPS matrices and refresh-safe IDs, V1-to-V2 migration, persistence validation and storage failure paths, keyboard interaction, rendered flows, accessibility, and all seven route entries. The production build and static route smoke check must return 404 for unknown paths. The existing account validation suite remains unchanged.

There is no backend, database, remote word service, real authentication, network matchmaking, analytics, or credential storage. Do not add extra games or features during this implementation. The Webdev site is not to be published. GitHub delivery uses the separately authorized repository and must preserve the Webdev-managed `origin`.
