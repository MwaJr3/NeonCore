# NEONCORE Game Hub Implementation Plan — V1

> **Execution:** Native implementation was selected earlier. Begin only after the user approves this revised plan, task tracker, capability map, and final specifications. Complete and pass each task's gate before dependent work. One fresh independent reviewer checks the full integrated result before GitHub delivery.

**Goal:** Build the NEONCORE lobby at `/` with local Connect Four, Tic Tac Toe, and Hangman, while preserving the existing sign-up/login experience at `/access`, then safely commit, push, and merge the complete project to `https://github.com/MwaJr3/NeonCore`.

**Architecture:** Convert the existing client-only static page to a React/Sass/Vite multipage site with physical route entries and plain anchor navigation. Preserve the access experience and validation. Keep rules, match transitions, and storage feature-local and pure; persist only validated local game state. Do not add a backend or online matchmaking.

**Tech Stack:** React/React DOM, Vite, Sass, Vitest, jsdom, React Testing Library, `@testing-library/user-event`, axe-core, Node 22, npm 10.9.9. The existing validation suite remains on Node's built-in runner.

**Specifications:** [Capability map](../spec/capability-map.md); [Foundation](../spec/SPEC-foundation.md); [Connect Four](../spec/SPEC-connect-four.md); [Tic Tac Toe](../spec/SPEC-tic-tac-toe.md); [Hangman](../spec/SPEC-hangman.md); [Game lobby](../spec/SPEC-game-lobby.md).

## Global constraints

- Routes are `/`, `/games/connect-four`, `/games/tic-tac-toe`, `/games/hangman`, and `/access`; each must load directly and after refresh from static production output.
- Pin `packageManager` to `npm@10.9.9`; set `.nvmrc` to `22` and `engines.node` to `">=22 <23"`; keep exact dependency resolutions in `package-lock.json`.
- The exact full test command is `node --test tests/validation.test.js && vitest run`. Vitest includes only `src/**/*.test.{js,jsx}`. `npm run test:a11y` is `vitest run --testNamePattern='axe:'`.
- Preserve the existing logo, fonts, account IDs/names, sign-up/login behavior, validation, privacy copy, legal dialog, keyboard and screen-reader behavior, and local-only submission at `/access`. Do not rewrite `app.js`, `validation.js`, or access styling except minimal path changes proven necessary.
- Local-only play: no backend, accounts, telemetry, remote words, online matchmaking, or network game calls. Never transmit or store account credentials.
- All browser storage records are versioned and validated. Failed reads/writes/removals must not crash or block play. Report when progress cannot be saved or a discarded record might return after refresh.
- Do not drive a computer move, score increment, or replay from a mount effect. Game transitions are pure and deterministic; AI replies and terminal score changes happen exactly once under Strict Mode/remounts.
- Mobile-first layout from 320 CSS pixels; visible focus, keyboard/touch parity, non-color status, reduced-motion behavior, readable contrast, and no horizontal overflow.
- Every task passes its specified tests/build gate before dependent work starts. Keep `dist/` and `node_modules/` out of Git; `.gitignore` already excludes them.
- Preserve the Webdev-managed `origin`; do not publish the Webdev site. GitHub delivery uses a separate target remote/explicit URL and a safe short-lived branch.

## Review focus

1. **Strict Mode and computer turns:** a Connect Four Red opening, each computer response, and a terminal score occur once; Tic Tac Toe O responds and a terminal score is recorded once. Pin pure transition and rendered component tests.
2. **Hydration and browser storage failures:** do not overwrite a saved match before hydration. A later `setItem()` or `removeItem()` failure leaves the current action/navigation usable and announces the correct warning. Pin adapter and component tests for each game.
3. **Impossible Hangman records:** validate category-word membership, unique uppercase guesses, derived win/loss, eight-error cap, and paused-terminal consistency. Reject impossible records and recover safely.
4. **Hangman dictionary/RNG defects:** every category has at least 12 unique valid words; empty/duplicate/invalid entries and injected random values outside `[0,1)` are rejected. Pin deterministic boundary tests.
5. **Static route and mobile regressions:** direct/refresh/trailing-slash requests return the correct page and nested assets; 320px, keyboard focus, touch targets, reduced motion, and `/access` behavior are checked in the integrated pass.

## File structure and interfaces

```text
.nvmrc                                      # Node 22
package.json                                # pinned scripts/runtime/dependencies
package-lock.json                           # exact dependency resolutions
vite.config.js                              # physical multipage build entries
vitest.config.js                            # src-only Vitest discovery
index.html                                  # React lobby entry at /
access/index.html                           # preserved account page at /access
games/connect-four/index.html                # direct Connect Four entry
games/tic-tac-toe/index.html                 # direct Tic Tac Toe entry
games/hangman/index.html                     # direct Hangman entry
manus-routes.json                            # all five public route records
public/manus-routes.json                     # matching public route records
src/main.jsx                                 # lobby bootstrap
src/App.jsx                                  # lobby composition
src/components/SiteHeader.jsx                # logo and shared navigation
src/styles/main.scss                         # shared NEONCORE tokens/base styles
src/lobby/{LobbyPage,GameLauncher}.jsx        # three game launchers
src/games/connect-four/{game,storage}.js      # rules, AI, pure match actions, persistence
src/games/connect-four/{GamePage,ConnectFourBoard}.jsx
src/games/connect-four/connect-four.scss
src/games/tic-tac-toe/{game,storage}.js       # rules, minimax, pure match actions, persistence
src/games/tic-tac-toe/{GamePage,TicTacToeBoard}.jsx
src/games/tic-tac-toe/tic-tac-toe.scss
src/games/hangman/{words,game,storage}.js     # validated dictionaries, rules, persistence
src/games/hangman/{GamePage,HangmanBoard,LetterKeyboard}.jsx
src/games/hangman/hangman.scss
scripts/smoke-routes.mjs                     # production direct-route smoke test
requirements.md, architecture.md              # current-state product/architecture docs
spec/ and tasks/                              # approved planning source of truth
```

**Connect Four API:** `createInitialBoard()`, `getNextPlayer(board)`, `applyMove(board, column, player)`, `getWinner(board)`, `isDraw(board)`, `chooseComputerMove(board, player, difficulty)`, `startMatch(mode, difficulty, scores)`, and `dropDisc(match, column)`. `dropDisc` applies the active human/local move plus at most one computer response and one terminal score transition.

**Tic Tac Toe API:** `createInitialBoard()`, `getNextPlayer(board)`, `applyMove(board, index, player)`, `getWinner(board)`, `isDraw(board)`, `chooseOptimalMove(board, 'O')`, `createMatch(mode, scores)`, and `playMove(match, index)`. In computer mode, `playMove` includes at most one O response and one terminal score transition.

**Hangman API:** `validateDictionaries(wordLists)`, `selectWord(category, randomSource)`, `createMatch(category, randomSource)`, `guessLetter(match, letter)`, `getOutcome(match)`, `loadGameState(storage, wordLists)`, `saveGameState(storage, record)`, and `clearGameState(storage)`. Persist `{ version: 1, category, word, guessedLetters, paused }`; derive wrong count and outcome.

**Board-game storage API:** `loadGameState(storage) -> { state, available }`, `saveGameState(storage, state) -> boolean`. Use exact keys `neoncore.connect-four.v1` and `neoncore.tic-tac-toe.v1`; derive turn/result from the board.

## Tasks

### Task 1: Pin React, Vite, Sass, and test runners

**Files:** Modify `package.json`; create `package-lock.json`, `.nvmrc`, `vite.config.js`, and `vitest.config.js`.

**Interfaces:** Pin Node/npm as above. Produce `npm run dev`, `npm test`, `npm run test:a11y`, `npm run build`, `npm run preview`. Node runs only `tests/validation.test.js`; Vitest includes only `src/**/*.test.{js,jsx}`.

- [ ] Add/adjust toolchain tests and configuration so the existing Node suite is not discovered by Vitest and vice versa.
- [ ] Install compatible exact React/React DOM, Vite/plugin-react, Sass, Vitest, jsdom, Testing Library, user-event, and axe-core versions; commit the lockfile.
- [ ] Set scripts exactly: `test: node --test tests/validation.test.js && vitest run`; `test:a11y: vitest run --testNamePattern='axe:'`; `build: vite build`; add `dev`/`preview` scripts.
- [ ] Run `npm ci`, `npm test`, and `npm run build`; confirm the untouched access page remains in the output.

**Gate:** `npm ci`, existing validation suite, Vitest discovery check, and production build pass.

### Task 2: Preserve the existing account experience at `/access`

**Files:** Create `access/index.html` and `src/access/access-contract.test.js`; update Vite inputs and both route manifests as needed.

**Interfaces:** Existing account contract is in `index.html`, `app.js`, `validation.js`, `styles.css`, and `tests/validation.test.js`.

- [ ] Write a failing contract test for sign-up/login form IDs, field names, skip link, legal dialog, privacy copy, and local-only behavior.
- [ ] Copy the current account HTML into the `/access` entry. Change only paths needed for root-relative CSS, JS, fonts, and images to load under `/access`.
- [ ] Preserve form markup, labels, accessibility, validation, and controller behavior; do not rewrite access JavaScript or styling.
- [ ] Register `/access` as a Vite entry. Inspect the attached Webdev project's current preview/build configuration and its project guide; configure Vite Preview on port 3000 and `dist/` output without publishing.
- [ ] Run the access contract test, `npm test`, and production build; confirm all access assets resolve.

**Gate:** Access regression and build pass; current root remains functional until Task 3.

### Task 3: Add the React root and shared Sass base

**Files:** Replace root `index.html`; create `src/main.jsx`, `src/App.jsx`, `src/App.test.jsx`, and `src/styles/main.scss`.

**Interfaces:** `App` is the root lobby component; page root has `lang="en"`, a skip link, one `main#main-content`, and a temporary nonblank heading.

- [ ] Add a failing root test for title, main landmark, skip-link target, and heading.
- [ ] Mount React with `createRoot`; create accessible dark-theme Sass tokens without touching `/access` styling.
- [ ] Run root/access regression, `npm test`, and build.

**Gate:** Root React entry and `/access` both load from `dist/`.

### Task 4: Build the shared NEONCORE header

**Files:** Create `src/components/SiteHeader.jsx`, `SiteHeader.scss`, and `SiteHeader.test.jsx`; update `src/App.jsx`.

**Interface:** `<SiteHeader currentPath="..." />` exposes the supplied logo and links to home, all three games, and `/access`, using real anchors and accurate `aria-current`.

- [ ] Test logo name, route hrefs, current-page state, keyboard focus, and an `axe: header` case.
- [ ] Implement the responsive header from the existing brand tokens; keep each game's palette out of the common shell.
- [ ] Run component/axe tests and build; inspect 320px navigation.

**Gate:** Shared navigation tests and build pass.

### Task 5: Register the three game route entries

**Files:** Create `games/connect-four/index.html`, `games/tic-tac-toe/index.html`, and `games/hangman/index.html`; update `vite.config.js`, `manus-routes.json`, and `public/manus-routes.json`.

**Interface:** Vite emits five physical entries: root, three game routes, and `/access`. Each game shell has its own title, skip link, main landmark, and labelled mount.

- [ ] Create a failing route-manifest/build assertion for all five public paths.
- [ ] Add the three semantic shell entries and matching metadata; no fake playable UI and no JavaScript-only router.
- [ ] Confirm all route declarations agree and the production build emits each entry.

**Gate:** All five static entries are emitted; dependent game modules can start.

### Task 6: Implement Connect Four rules, AI, and pure match transitions

**Files:** Create `src/games/connect-four/game.js` and `game.test.js`.

**Interface:** Flat 42-cell board (`null | 'red' | 'yellow'`); 7×6 gravity; Red opens; legal local or AI move; four-in-a-row win; full nonwinning board draw. `startMatch(mode, difficulty, scores)` starts fresh; computer mode includes exactly one Red opening. `dropDisc(match, column)` is pure and makes at most one computer reply.

- [ ] Test dimensions, landing row, wrong-turn/range/full/terminal rejection, immutability, all horizontal/vertical/diagonal wins for both players, near-win, draw, and restart behavior.
- [ ] Test all difficulties take an immediate win and block an immediate loss; pin deterministic tie breaks and only-legal-column behavior.
- [ ] Test `startMatch('computer', ...)` includes one Red opening; each Yellow `dropDisc` has at most one Red reply; score increments once at terminal and does not increment again after a terminal action.
- [ ] Implement Casual depth 2, Standard depth 4, Expert depth 6; all levels check forced win/block; Standard/Expert use alpha-beta, center-first order, and positional/window scoring.
- [ ] Run engine tests; bound Expert search with a generous non-flaky timeout check.

**Gate:** Pure rule, tactical AI, transaction, and runtime tests pass.

### Task 7: Persist Connect Four state safely

**Files:** Create `src/games/connect-four/storage.js` and `storage.test.js`.

**Interface:** Key `neoncore.connect-four.v1`; record `{ version: 1, board, mode, difficulty, scores }`. Validate gravity/counts/winners/scores. Expose `loadGameState(storage)` and `saveGameState(storage, state)`.

- [ ] Test empty/midgame/terminal round trips and mode/difficulty/score persistence.
- [ ] Reject malformed JSON, unsupported schema, invalid board/gravity, dual winners, invalid scores, and absent/throwing storage.
- [ ] Test successful hydration followed by throwing `setItem()`; adapter reports failure without changing gameplay state.
- [ ] Implement safe default recovery, no-throw saves, and a clear `available` result.
- [ ] Run adapter tests and `npm test`.

**Gate:** Valid records restore; corrupt/unavailable storage is safe; late write failure passes.

### Task 8: Build the accessible Connect Four interface

**Files:** Create `GamePage.jsx`, `ConnectFourBoard.jsx`, `connect-four.scss`, and `GamePage.test.jsx`.

**Interface:** Local two-player and human-Yellow-vs-computer-Red modes, difficulty selector, rules, board, scores, status, restart, and persistence warning.

- [ ] Test named/keyboard column controls, local alternating play, exactly-once Red opening/reply/score under React Strict Mode, full-column blocking, mode reset with scores retained, difficulty changes, announcements, and late-write warning while play continues.
- [ ] Add `axe: new`, `axe: active`, `axe: result`, and `axe: storage warning` cases.
- [ ] Style the reference's violet surround, white grid, dark outline, pink/red and yellow discs; keep controls usable at 320px and mark motion reduced.
- [ ] Add short transform-based CSS disc entry for the new disc only; reduced-motion preference shows the final state immediately.
- [ ] Run component, axe, and build checks.

**Gate:** Connect Four interface is responsive, keyboard-operable, accessible, and persistent.

### Task 9: Wire Connect Four's direct route

**Files:** Create `src/games/connect-four/main.jsx` and `GameEntry.test.jsx`; update `games/connect-four/index.html`.

- [ ] Test the route entry references only the Connect Four bootstrap and page component.
- [ ] Add root-safe mount/title/description and feature-local Sass import.
- [ ] Run engine/component tests and production build; verify route assets exist.

**Gate:** `/games/connect-four` serves its own playable page.

### Task 10: Implement Tic Tac Toe rules, optimal AI, and pure match transitions

**Files:** Create `src/games/tic-tac-toe/game.js` and `game.test.js`.

**Interface:** Flat nine-cell board (`null | 'X' | 'O'`); X starts; local two-player or human-X/computer-O. `createMatch(mode, scores)` starts fresh; `playMove(match, index)` is a pure move plus at most one O reply.

- [ ] Test legal turn sequence, occupied/range/wrong-turn/terminal rejection, immutability, all eight win lines for both players, draw, and reset.
- [ ] Test immediate win, immediate block, draw-preserving move, and no illegal move on full/terminal boards.
- [ ] Exhaustively enumerate legal human play and verify optimal O never loses.
- [ ] Test `playMove` makes no more than one O response and increments a terminal score exactly once.
- [ ] Implement deterministic minimax with depth-aware quicker-win/slower-loss scoring and stable tie breaking; keep it pure.
- [ ] Run engine and exhaustive tests; confirm they complete promptly.

**Gate:** Complete rules and never-losing AI tests pass.

### Task 11: Persist Tic Tac Toe state safely

**Files:** Create `src/games/tic-tac-toe/storage.js` and `storage.test.js`.

**Interface:** Key `neoncore.tic-tac-toe.v1`; record `{ version: 1, board, mode, scores }`. Derive turn/result; expose `loadGameState(storage)` and `saveGameState(storage, state)`.

- [ ] Test empty, active, and terminal round trips plus mode and scores.
- [ ] Reject malformed JSON/schema, impossible mark parity, dual winners, invalid scores, and inaccessible storage.
- [ ] Test successful hydration followed by throwing `setItem()`; saving returns failure but legal play continues.
- [ ] Implement validated recovery and safe writes; terminal load never increments a score again.
- [ ] Run adapter tests and `npm test`.

**Gate:** Valid saved state restores; invalid or later-failing storage does not break play.

### Task 12: Build the accessible Tic Tac Toe interface

**Files:** Create `GamePage.jsx`, `TicTacToeBoard.jsx`, `tic-tac-toe.scss`, and `GamePage.test.jsx`.

- [ ] Test local turns, AI win/block, occupied/terminal squares, mode-reset with score retention, restart, exactly-once O response/score under Strict Mode, restore after remount, and late-write warning.
- [ ] Add axe cases named `axe:`; test native square buttons by Tab/Enter/Space and accessible X/O text.
- [ ] Implement the approved teal/cyan/gold game surface within NEONCORE shell, clear scoreboard/status, visible focus, and at least 44px touch targets.
- [ ] Check 320px/375px and reduced-motion behavior; do not add unnecessary animation.
- [ ] Run component/axe tests and build.

**Gate:** Tic Tac Toe is responsive, accessible, locally persistent, and never-losing against legal play.

### Task 13: Wire Tic Tac Toe's direct route

**Files:** Create `src/games/tic-tac-toe/main.jsx` and `GameEntry.test.jsx`; update `games/tic-tac-toe/index.html`.

- [ ] Test that the entry mounts only the Tic Tac Toe page.
- [ ] Add root-safe mount, page metadata, and stylesheet import.
- [ ] Run Tic Tac Toe tests/build and verify emitted page/assets.

**Gate:** `/games/tic-tac-toe` serves its own playable page.

### Task 14: Validate Hangman dictionaries and implement pure rules

**Files:** Create `src/games/hangman/words.js`, `words.test.js`, `game.js`, and `game.test.js`.

**Interface:** Six category IDs and at least 12 unique valid uppercase words each; allowed word pattern is `^[A-Z]+(?:[ -][A-Z]+)*$`. `selectWord(category, randomSource)` uses `Math.floor(random * wordCount)` and throws `RangeError` unless the source value is finite and in `[0,1)`. `guessLetter(match, letter)` and `getOutcome(match)` are pure.

- [ ] Test each category count and dictionary rejection for duplicate, empty, and invalid-character entries.
- [ ] Test deterministic first/last/bucket selection bounds and invalid RNG values (`NaN`, infinities, negative, `1`, and above `1`).
- [ ] Test case normalization, all matching positions, separators, distinct wrong guesses, duplicate/invalid guesses, exact-eight loss, win, and terminal-input rejection.
- [ ] Implement injectable selection and immutable transitions with no browser dependencies.
- [ ] Run dictionary and game tests.

**Gate:** All word data and game rules are validated and deterministic.

### Task 15: Persist and clear Hangman matches safely

**Files:** Create `src/games/hangman/storage.js` and `storage.test.js`.

**Interface:** Key `neoncore.hangman.v1`; record `{ version: 1, category, word, guessedLetters, paused }`; expose `loadGameState(storage, wordLists)`, `saveGameState(storage, record)`, and `clearGameState(storage)`.

- [ ] Test active/paused/won/lost round trips and malformed JSON/version/category/word.
- [ ] Reject non-unique or non-uppercase/non-A–Z guesses, more than eight wrong guesses, simultaneous derived win/loss, and paused terminal records.
- [ ] Test word belongs to its category; derive outcome instead of expecting a saved outcome field.
- [ ] Test `setItem()` failure after successful hydration and `removeItem()` failure. A failed clear returns failure but does not throw; it must not itself re-save the discarded record.
- [ ] Implement no-throw recovery, save, and clear; make clear report success/failure to the UI.
- [ ] Run storage tests.

**Gate:** Only valid records restore; save/clear errors are reported without blocking a player action.

### Task 16: Build the accessible Hangman flow and interface

**Files:** Create `GamePage.jsx`, `HangmanBoard.jsx`, `LetterKeyboard.jsx`, `hangman.scss`, and `GamePage.test.jsx`.

- [ ] Test main menu, How to Play, category selection, active match, pause, resume-same-match, win/loss, Play Again-same-category, New Category, Quit Game, and focus transitions.
- [ ] Test both physical A–Z and on-screen keys; duplicates/repeat, modifiers, paused, and terminal input do not consume a guess.
- [ ] Test New Category/Quit attempt to clear storage and continue when `removeItem()` fails with a warning that the saved match may reappear; verify the discarded state is not re-saved on transition.
- [ ] Test `setItem()` failure after hydration; guesses remain applied and a persistence warning is announced.
- [ ] Add axe coverage for menu/category/active/pause/win/loss/save-warning/clear-warning states; manually test a keyboard-only full game.
- [ ] Implement screenshot-matched blue-violet surfaces, bright blue controls, word tiles, explicit remaining-errors text, and mobile A–Z layout. Follow `prefers-reduced-motion` if any nonessential motion is used.
- [ ] Run component, axe, and build checks.

**Gate:** Hangman flow, impossible-state recovery, clear behavior, warnings, and keyboard-only play pass.

### Task 17: Wire Hangman's direct route

**Files:** Create `src/games/hangman/main.jsx` and `GameEntry.test.jsx`; update `games/hangman/index.html`.

- [ ] Test the entry references the Hangman bootstrap and mounts only the Hangman page.
- [ ] Add page-specific title/description, root-safe mount, and Sass import.
- [ ] Run Hangman tests and build; verify emitted route and assets.

**Gate:** `/games/hangman` loads and refreshes to the playable Hangman page.

### Task 18: Integrate the three-game lobby

**Files:** Create `src/lobby/LobbyPage.jsx`, `GameLauncher.jsx`, `lobby.scss`, and `LobbyPage.test.jsx`; update `src/App.jsx`.

- [ ] Test one main landmark, NEONCORE identity, three exact game destinations, and `/access` account link.
- [ ] Add `axe: lobby`; test keyboard order, focus, and real anchors.
- [ ] Implement mobile-first launch choices with all three games discoverable at 320px and no fabricated metrics/social proof.
- [ ] Run lobby/axe tests and build.

**Gate:** All destinations are reachable from the lobby and all game routes are playable.

### Task 19: Reconcile requirements and architecture documentation

**Files:** Update `requirements.md` and `architecture.md`.

- [ ] Update purpose, routes, three games, local storage, validation/accessibility, and local-only boundaries to match the approved specs.
- [ ] Preserve the existing account requirements and NEONCORE identity; document React/Sass/Vite multipage structure and pinned commands.
- [ ] Check both documents against implementation and run `npm test` plus build.

**Gate:** Project docs accurately describe the shipped scope and do not claim real authentication or network play.

### Task 20: Run integrated application verification

**Files:** Create `scripts/smoke-routes.mjs`; add `verify:routes` script to `package.json`.

- [ ] Test production preview requests for `/`, all three game paths, and `/access`, with and without trailing slashes; assert page-specific titles/IDs and referenced assets return successfully.
- [ ] Run fresh `npm ci`, `npm test`, `npm run test:a11y`, `npm run build`, and `npm run verify:routes`; record actual outcomes.
- [ ] Inspect Webdev Preview in desktop and mobile widths; directly navigate/reload all routes. Exercise C4 local/computer modes and AI, TTT local/computer and persistence, Hangman categories/keyboard/pause/result/refresh/clear, and `/access` form validation/password toggles/login switch/simulated success.
- [ ] Check 320px, 200% zoom, reduced motion, focus, storage warning paths, no network calls, no credentials persisted, and no accidental publication.

**Gate:** Full suite/build/route checks pass and manual acceptance flows match the specs.

### Task 21: Obtain independent integrated review

**Files:** Review-only pass over the complete branch; any required fixes touch their owning source/test files.

- [ ] Give a fresh independent reviewer the full diff and approved specs. Request a blocker-focused review of account regressions, game rules/AI, exactly-once transitions/scores, all storage failures, Hangman validation/clear behavior, accessibility, responsive layouts, route refresh, and scope.
- [ ] Fix only evidenced findings in the owning tasks; run the relevant task gates and the complete Task 20 suite again.
- [ ] Ask the reviewer to confirm blocker fixes; save the review findings and final verification result with the delivery notes.

**Gate:** No unresolved blocking findings; every fix has passing tests.

### Task 22: Deliver safely to the requested GitHub repository

**Files:** Git branches and remote configuration only; preserve all existing source/config unless GitHub's actual base requires a safe integration adjustment.

- [ ] Use the session's authorized GitHub connector/CLI path. Inspect access, `MwaJr3/NeonCore` default branch, existing tree/history, and branch protections before creating a delivery branch.
- [ ] Preserve the current Webdev-managed `origin`. Add/use a separate GitHub remote name or explicit target URL; never repoint `origin` to GitHub.
- [ ] Base the short-lived delivery branch on the target default branch when histories match. If histories or project contents differ, compare exact trees and integrate only through a safe branch/PR workflow; stop and report unresolved conflicts rather than force-pushing or overwriting unrelated work.
- [ ] Stage only the intended project/spec/task/documentation changes; inspect staged diff for secrets, credentials, unexpected deletions, `node_modules`, and generated `dist/` (ignored by the repository).
- [ ] Commit after Task 20 and Task 21 pass, push the feature branch to GitHub, and use the repository's safe merge/PR procedure. Satisfy required checks; do not bypass protections or force-push.
- [ ] After merge, verify the resulting commit and five-route project content on the target default branch. If connector access, permissions, checks, or protections block a safe merge, stop and report the precise blocker and branch state.

**Gate:** The verified project is merged to the requested repository's default branch; Webdev publishing remains untouched.

## Dependency graph and verification gates

```text
T1 toolchain
  └─ T2 preserve /access
      └─ T3 React root/shared styles
          └─ T4 shared header ─┐
          └─ T5 all three static game entries ─┤
Foundation gate ────────────────────────────────┤
  ├─ T6 C4 rules/match → T7 C4 storage → T8 C4 UI → T9 C4 route ─┐
  ├─ T10 TTT rules/match → T11 TTT storage → T12 TTT UI → T13 route ├─
  └─ T14 Hangman words/rules → T15 storage → T16 UI → T17 route ───┤
                                                                    └─ T18 lobby
                                                                         └─ T19 docs
                                                                              └─ T20 integrated verification
                                                                                   └─ T21 independent review
                                                                                        └─ T22 GitHub delivery
```

After Task 5, the three game lanes are independent and may proceed in parallel or sequentially. Each lane completes rules, storage, UI, and direct route in that order. Lobby integration waits for all three playable destinations. GitHub delivery waits for integrated tests and independent review.
