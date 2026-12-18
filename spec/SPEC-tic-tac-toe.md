# Spec: NEONCORE Tic Tac Toe — V1 (`tic-tac-toe`)

**Status:** Updated proposal incorporating the accepted transaction-safety and storage-failure corrections; depends on `foundation` and awaits review with the expanded project spec set.

## Objective

Provide a compact, mobile-first Tic Tac Toe game reachable at `/games/tic-tac-toe`, playable as local two-player or solo against the computer. Save an in-progress match and local results/preferences in the browser so refresh does not erase the game. The computer opponent uses optimal minimax and can never lose to legal play.

## Assumptions

- Use the standard 3×3 board. X starts; players alternate. Three in a row horizontally, vertically, or diagonally wins. A filled board without a winner is a draw.
- Provide two local modes: **two players** on the same device and **vs computer**, with the human as X and the computer as O.
- Computer moves use deterministic minimax over all legal positions, maximizing O's result and minimizing X's result, with depth preference for quicker wins and slower unavoidable losses. The minimax function is pure; no service call, randomness, or worker is necessary for this search size.
- Persist the board, mode, and cumulative X/O/draw scores in a versioned `localStorage` record at `neoncore.tic-tac-toe.v1`. Derive current turn, win, and draw from the board to avoid redundant state. Switching mode starts a fresh board but keeps cumulative scores. Validate or safely reset malformed/impossible records. If storage is unavailable, play continues and the page announces that persistence is unavailable.
- In computer mode, one accepted X move and its O response are a deterministic transition. A terminal transition increments its result score exactly once. Do not make computer moves or update scores in mount effects; pure transitions must remain safe under React Strict Mode and remounts.
- Expose pure `createMatch(mode, scores)` and `playMove(match, index)` transitions. One legal X `playMove` includes at most one O response and awards one terminal score exactly once.
- Hydrate saved state before the first save. If a later `localStorage.setItem()` fails, keep accepting legal moves, show a persistence-unavailable warning, and do not crash or undo the current transition.

## Visual Reference

Use the newly supplied Tic Tac Toe challenge screenshot as an additional, game-specific reference. The visible game surface uses a quiet dark teal/blue field, slightly lifted blue-teal square cells, cyan X marks, golden-yellow O marks, and compact X-turn/reset/score controls. Keep the compact 3×3 board central and the X/tie/O scoreboard grouped directly beneath it. Treat the dimming and browser/gallery overlays as capture UI, not part of the design. Integrate this surface within the approved NEONCORE shell: preserve its logo and typography, keep strong visible keyboard focus, and add text/shape semantics so player identity is not communicated by color alone.

## Tech Stack

- React components and Sass from `foundation`.
- Pure JavaScript minimax, rules, and validated local storage.
- No routing, minimax, state-store, animation, or game-framework dependency beyond the approved foundation.

## Commands

```sh
npm test
npm run test:a11y
npm run build
```

## Project Structure

```text
games/tic-tac-toe/index.html            # Direct route entry
src/games/tic-tac-toe/GamePage.jsx      # Mode, scoreboard, status, and page flow
src/games/tic-tac-toe/TicTacToeBoard.jsx# 3×3 native-button board
src/games/tic-tac-toe/game.js           # Pure rules and minimax
src/games/tic-tac-toe/storage.js        # Versioned state validation and recovery
src/games/tic-tac-toe/tic-tac-toe.scss # Responsive game styles
src/games/tic-tac-toe/game.test.js      # Rules and optimal AI test coverage
src/games/tic-tac-toe/storage.test.js  # Persistence/corruption behavior
src/games/tic-tac-toe/GamePage.test.jsx# Interaction and announcement coverage
```

## Code Style

Use a nine-cell immutable board, derive active/result state from legal game state, and keep minimax isolated from React and browser APIs. Apply an X move and its optional O reply as one deterministic match transition; score terminal outcomes once and never from an effect. Use a native button per square with a descriptive accessible name and a visible mark; don't add custom keyboard behavior that duplicates native activation.

```js
const match = createMatch('computer', scores);
const next = playMove(match, index); // one X move, at most one O reply, one score update
```

## Testing Strategy

- Test first legal move, occupied-square rejection, turn sequence, immutability, and restart behavior.
- Test each of eight winning lines for X and O, non-wins, full-board draw, and no moves after a terminal state.
- Test optimal AI takes a forced win; blocks an immediate loss; chooses a drawing move when available; never loses against a full enumeration of legal human continuations (or an equivalent exhaustive oracle); handles a terminal/full board without selecting an illegal move.
- Test stored-state round trip (including game in progress after refresh), scores/mode, missing/invalid JSON, unknown schema version, impossible mark counts/turn parity, dual-winner boards, invalid scores, storage exceptions, and continued play when storage is unavailable. Include successful hydration followed by a throwing `setItem`; derive turn and result from the board.
- Component tests cover switching modes, X/O turns, exactly-once O responses and score changes under React Strict Mode, result/restart UI, status announcements, save-and-remount restoring a game, named cell buttons, keyboard/touch play, and later write-failure warnings without blocking play.
- Run axe-core against lobby-adjacent page states (new, in-progress, win/draw) and test at 320px/375px and reduced-motion preference.

## Boundaries

- **Always do:** Use legal moves only; compute results from the board; make the computer play optimally; preserve matches and local scores/preferences across reload where storage is available; communicate turn/result without relying only on X/O colors.
- **Ask first:** Network opponents, account-linked results, variants, timers, sound, or additional storage beyond this game's local browser state.
- **Never do:** Randomize computer turns; allow play on occupied cells or after game end; transmit game data; introduce a backend; block human move acceptance while nonessential animations run.

## Success Criteria

1. Tests cover all eight winning lines for each player, all tie/end behavior, invalid moves, and terminal states.
2. The computer always selects an optimal legal move. It wins if a forced win exists, blocks an immediate loss when a draw/win is possible, and never loses across exhaustive legal response testing.
3. A running match, score, and selected mode survive reload. Invalid, obsolete, inaccessible, or later failing storage cannot break play.
4. The board and controls fit 320px and above; each cell is keyboard-operable, clearly named and visibly focused; dynamic turns/results are announced.
5. Axe checks cover representative states and no unnecessary motion runs when reduced motion is enabled.
6. Direct navigation and reload at `/games/tic-tac-toe` resolve to this game.

## Out of Scope (Deferred)

- Online matches, profiles, cross-device sync, remote scoreboards, and tournament play.
- Adjustable Tic Tac Toe AI difficulty; default computer play is optimal.
- Alternate board dimensions, misère variants, hints, and undo history.

## Open Questions

- None. Board, first player, computer seat/algorithm, storage contract, and score semantics are specified for review.
