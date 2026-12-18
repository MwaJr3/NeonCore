# Capability Map: NEONCORE Local Game Hub

**Status:** Revised proposal incorporating the approved five-module architecture, Hangman persistence, and the user's latest Hangman refinements. Final review of the complete specs and expanded plan is required before implementation.

## Approved module boundaries

| Module id | Responsibility | Depends on |
|---|---|---|
| `foundation` | Reproducible React + Sass + Vite multipage build, shared accessible UI, static routes, and preservation of the existing account flow at `/access`. | — |
| `connect-four` | Rules, local two-player and computer play, documented difficulty, responsive/accessible board, validated persistent match/settings/scores, and reduced-motion-aware disc animation. | `foundation` |
| `tic-tac-toe` | Local two-player and optimal computer play, responsive/accessible board, and versioned saved match/mode/scores. | `foundation` |
| `hangman` | Main menu and rules, category selection, local random-word Hangman, keyboard/on-screen alphabet input, eight-error loss limit, win/loss states, pause actions, and versioned persisted match state. | `foundation` |
| `game-lobby` | NEONCORE landing page at `/` with real links to all three games and the preserved account experience. | `foundation`, `connect-four`, `tic-tac-toe`, `hangman` |

**Build order:** `foundation` → `connect-four`, `tic-tac-toe`, and `hangman` (independent game lanes) → `game-lobby` → verified GitHub delivery.

The three game modules are independently testable after the foundation. The lobby integrates them after all three playable destinations are ready.

## Approved Hangman scope

1. Add direct static route `/games/hangman` and a third real game launcher at `/`.
2. Open on a main menu with “How to Play” and “Play”; starting a game opens the category selector. The categories shown in the supplied reference are Movies, TV Shows, Countries, Capital Cities, Animals, and Sports.
3. Ship at least 12 unique valid local words per category. Reject empty/duplicate/invalid dictionary entries and invalid injected random-source values; test uniform selection bounds deterministically.
4. Select one random word locally from the chosen category. Correct guesses reveal matching letters; spaces and hyphens display immediately. Eight incorrect letter guesses cause a loss; revealing all letters wins.
5. During an active match, Pause opens Continue (resume the same match), New Category (discard the match and return to category selection), and Quit Game (discard the match and return to the Hangman menu). After a win/loss, Play Again starts a new word in the same category; New Category opens the picker; Quit Game returns to the menu.
6. Provide an on-screen A–Z button keyboard and physical-keyboard letter entry. All states and controls must work without a pointer. Keep visible focus, descriptive accessible names, text describing remaining errors, and polite guess/outcome announcements; do not rely on the gallows drawing or color alone.
7. Persist the category, word, unique uppercase guessed letters, and pause flag at `neoncore.hangman.v1`; derive wrong guesses and outcome. Reject invalid category/word membership, invalid guesses, more than eight wrong guesses, simultaneous derived win/loss, and paused terminal state. On explicit New Category or Quit, attempt to clear storage. A failed removal never blocks the action and warns that the old match may reappear after refresh. Other storage failures never block play.
8. No online play, multiplayer, accounts, analytics, backend, or remote word service.

The Hangman screenshot is a game-specific visual reference for the main menu, category screen, board, and outcome overlay. Ignore its browser/challenge-page chrome. Retain the shared NEONCORE shell and do not copy capture overlays into the site.

## Previously approved scope, retained

1. The website remains static and client-only. Preserve the NEONCORE logo, fonts, and existing sign-up/login validation, simulated submission, privacy behavior, legal dialog, accessibility, and account form IDs/names at `/access`.
2. Routes are `/`, `/games/connect-four`, `/games/tic-tac-toe`, `/games/hangman`, and `/access`; each must load directly and after refresh from the production static build.
3. The Connect Four, Tic Tac Toe, and Hangman screenshots remain distinct game-surface references. Keep the NEONCORE shell common and confine each game palette to its own surface.
4. Connect Four retains its 7×6 rules, Red opening, human-Yellow-vs-computer-Red mode, and Casual/Standard/Expert bounded AI contract. Tic Tac Toe retains 3×3 rules and never-losing minimax. Persist the two board games' validated boards, modes/settings, and local scores under their approved versioned keys; derive their turn and result from the board.
5. Use React components and Sass, plain static-page links, pure game logic, mobile-first layouts down to 320 CSS pixels, visible focus/hover states, reduced-motion behavior, and no unnecessary dependencies or backend.

## Cross-cutting implementation decisions

- Run the existing Node suite explicitly as `node --test tests/validation.test.js && vitest run` to avoid Node's broad test-file discovery overlapping Vitest-owned source tests.
- Pin `packageManager` to `npm@10.9.9`; declare Node 22 with `.nvmrc` and `engines: { "node": ">=22 <23" }`; preserve exact resolutions in `package-lock.json`.
- Make computer opening/response and terminal scoreboard updates deterministic, transaction-safe, and exactly once across React Strict Mode/remounts; do not perform game actions or increment scores in mount effects.
- If a later localStorage write fails after a successful load, keep gameplay available, display a persistence warning, and avoid crashing. Test this in every applicable adapter and game component.
- Each task passes its specified tests/build gate before dependent work starts; the final integrated check remains independent and comprehensive.

## Requested repository delivery

The user requested that the completed project be committed, pushed, and merged to `https://github.com/MwaJr3/NeonCore`. Preserve the attached Webdev project's managed `origin`; its current URL is not the requested GitHub remote. Verify GitHub access, the target repository's default branch, existing content, and merge protections before delivery. Use a separate appropriate GitHub remote and short-lived feature branch, never force-push, and stop/report if access or branch protections prevent a safe merge. Build, tests, and an exact-diff/target review precede the remote merge.

## Approval gates

The user approved the five-module architecture, Hangman persistence, Native execution method, and four cross-cutting plan corrections. The latest Hangman review also approves the terminal actions, dictionary validation, impossible-state checks, and best-effort clear behavior. Final review of this updated map, detailed specs, plan, tracker, and verification procedure is still required before implementation. Do not change application code before approval of that package.
