# NEONCORE product requirements

## Purpose and route map

Build a responsive, client-only NEONCORE arcade with a local game lobby at `/`, three playable games, and the existing operator sign-up/login experience preserved at `/access`.

| Route | Experience |
| --- | --- |
| `/` | Lobby with real links to all three games and account access |
| `/games/connect-four` | Local two-player or computer Connect Four |
| `/games/tic-tac-toe` | Local two-player or computer Tic Tac Toe |
| `/games/hangman` | Local category-based Hangman with saved progress |
| `/access` | Preserved sign-up/login prototype |

All five routes must load directly and after refresh from the static production build.

## Lobby and shared navigation

- Keep the NEONCORE identity and supplied logo visible across the arcade.
- Provide one main landmark, a skip link, and ordinary keyboard-accessible anchors to all game routes and `/access`.
- State clearly that game play is local and does not require an account.
- Keep the lobby usable from 320 CSS pixels without horizontal overflow.

## Connect Four

- Present the rules and a responsive 7-column by 6-row board.
- Support local alternating play and a human-versus-computer mode. Red opens; the human plays Yellow against the computer's Red.
- Provide Casual, Standard, and Expert computer difficulty, with tactical wins and blocks at every level.
- Preserve the match, mode, difficulty, and local scores at `neoncore.connect-four.v1`.
- Make board interaction keyboard and touch accessible. Animate a newly placed disc only when motion is allowed.

## Tic Tac Toe

- Present a responsive 3-by-3 board and support local two-player or human-X-versus-computer-O play.
- The computer must take immediate wins, block immediate losses, and never lose against legal human play.
- Preserve the match, mode, and local scores at `neoncore.tic-tac-toe.v1`.
- Use accessible native square buttons, text-based X/O names, visible focus, and touch-sized controls.

## Hangman

- Open on a main menu with rules and a category picker for Movies, TV Shows, Countries, Capital Cities, Animals, and Sports.
- Ship at least 12 unique uppercase valid words per category. Select uniformly from the local list. Reject empty, duplicate, malformed entries and invalid injected random values.
- Reveal every occurrence of a correct letter. Show spaces and hyphens automatically. Only distinct incorrect guesses count. Lose after eight wrong guesses; win by revealing every letter.
- Accept guesses through native A–Z buttons or physical letter keys. Ignore duplicates, repeat events, modifiers, paused input, and terminal input.
- Pause offers Continue (resume the same word), New Category (discard the match and open the picker), and Quit Game (discard the match and return to the menu).
- After a result, Play Again starts a new random word in the same category. New Category opens the picker. Quit Game returns to the menu.
- Persist only version, category, word, unique uppercase guesses, and paused state at `neoncore.hangman.v1`. Derive the pattern, wrong-guess count, and outcome. Reject invalid membership, malformed guesses, more than eight wrong guesses, simultaneous derived win/loss, and paused terminal records.
- On New Category or Quit Game, attempt to remove the old save. A removal failure must not block navigation and must warn that the save may reappear after refresh. Read/write failures must not block play; a failed write never rolls back a legal guess.

## Preserved account experience

- Preserve the supplied NEONCORE logo, sign-up and login behavior, form IDs/names, validation, password-strength meter, independent show/hide controls, Caps Lock warning, Operator ID readout, legal dialog, privacy wording, loading/success states, keyboard support, and screen-reader feedback.
- Keep account submission simulated and local. Do not transmit or persist callsign, email, or password. Do not claim a real account was created or that credentials were verified.
- Preserve the current account HTML, `app.js`, `validation.js`, and styles except for path changes needed to serve `/access`.

## Accessibility and responsive behavior

- Target current mobile and desktop browsers down to 320 CSS pixels and at 200% zoom.
- Use semantic landmarks, a skip link, meaningful headings, native links and buttons, visible high-contrast focus, readable status text, and descriptive accessible names.
- Do not use color or illustrations as the only way to convey turn, health, errors, or outcome.
- Support complete keyboard play and touch interaction. Respect `prefers-reduced-motion`.
- Keep all game surfaces and shared navigation responsive without horizontal overflow.

## Runtime, storage, and testing

- Use React, React DOM, Vite, Sass, native JavaScript game rules, and local browser storage only for game progress and scores.
- Pin `packageManager` to `npm@10.9.9`; pin Node 22 in `.nvmrc` and `engines.node` as `>=22 <23`; commit exact dependency resolutions.
- Run `npm ci`, `npm test`, `npm run test:a11y`, `npm run build`, and `npm run verify:routes`.
- Keep the existing Node validation suite on `node --test tests/validation.test.js`; Vitest owns `src/**/*.test.{js,jsx}`.
- Test rules, wins, losses, draws, AI decisions, saved-state validation, storage failures, keyboard behavior, axe coverage, static route output, and `/access` regressions.

## Boundaries

No backend, real authentication, accounts, network matchmaking, remote dictionaries, leaderboards, telemetry, analytics, or unnecessary dependencies. Never transmit or store account credentials. Publishing the Webdev site is not part of this scope.
