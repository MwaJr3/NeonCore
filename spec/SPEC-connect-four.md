# Spec: NEONCORE Connect Four — V1 (`connect-four`)

**Status:** Updated proposal incorporating the accepted transaction-safety and storage-failure corrections; depends on `foundation` and awaits review with the expanded project spec set.

## Objective

Provide a fast, mobile-first Connect Four game reachable at `/games/connect-four`. Players can play alternating turns on one device or play as Yellow against a local computer opponent. The interface explains the rules, reports turns and results, and follows the user-supplied purple/white/pink/yellow board reference while retaining NEONCORE navigation and identity outside the game board.

## Assumptions

- The board is the standard 7-column × 6-row Connect Four grid.
- Red and Yellow alternate; Red begins. A legal move drops a disc into the lowest unoccupied cell in the selected column. Four connected pieces vertically, horizontally, or diagonally win. A full board without a win is a draw.
- Local two-player mode and single-player-vs-computer mode share the same rules engine. In computer mode, the human is Yellow and the computer is Red, with the computer taking the opening move.
- Three difficulty presets are user-visible: **Casual**, **Standard**, **Expert**. All immediately take a winning move or block an immediate human win if available. Casual searches up to depth 2, Standard depth 4, Expert depth 6; Standard and Expert use alpha-beta pruning, center-first move ordering, and a documented window-based positional evaluator. Search must stay on the main thread and finish promptly for a 7×6 board. Depth is a cap, not a promise of equivalent skill on every position.
- Persist the active board, mode, chosen difficulty, and local Red/Yellow/draw score at the versioned key `neoncore.connect-four.v1`. Derive turn, win, and draw from the board rather than storing duplicate values. Changing mode starts a fresh board while keeping cumulative scores; changing difficulty affects the next computer move and never clears progress. No user profile or account data is involved.
- Computer opening/response and scoring are deterministic state transitions, not mount effects. In human-vs-computer mode Red's opening move happens exactly once when the mode starts; each Yellow move has at most one Red response. A transition that ends a game adds exactly one score. Pure transitions remain safe under React Strict Mode and page remounts.
- Expose pure `startMatch(mode, difficulty, scores)` and `dropDisc(match, column)` transitions. `startMatch('computer', ...)` includes one Red opening move; each legal Yellow `dropDisc` includes at most one Red response and awards one terminal score exactly once.
- Hydrate saved state before the first save. If a later `localStorage.setItem()` fails, keep accepting legal moves, show a persistence-unavailable warning, and do not crash or undo the current transition.

## Tech Stack

- React components and Sass from `foundation`.
- Pure JavaScript rules/AI/persistence adapters with no game-engine or state-management dependency.
- `localStorage` with schema-version checking, validation, reset/recovery for malformed records, and a no-storage fallback.

## Commands

```sh
npm test
npm run test:a11y
npm run build
```

## Project Structure

```text
games/connect-four/index.html            # Directly addressable route entry
src/games/connect-four/GamePage.jsx       # Page composition and controls
src/games/connect-four/ConnectFourBoard.jsx# Board grid and accessible drop controls
src/games/connect-four/game.js            # Pure board, move, win/draw, and AI logic
src/games/connect-four/storage.js         # Versioned load/save validation and fallback
src/games/connect-four/connect-four.scss  # Reference-matched responsive board
src/games/connect-four/game.test.js       # Rules, terminal states, and AI decisions
src/games/connect-four/storage.test.js    # Persistence and malformed-storage cases
src/games/connect-four/GamePage.test.jsx  # User flows, announcements, and accessibility
```

## Code Style

Represent the board as a fixed-size immutable value; `applyMove` rejects invalid columns and returns a new state for a legal move. Keep DOM and storage out of rules and AI functions. Handle opening/response and exactly-once score changes through pure match transitions, never a mount effect. Avoid cloning/re-rendering unrelated controls or attaching animation state to every cell.

```js
const match = startMatch('computer', 'standard', scores);
const next = dropDisc(match, column); // one human move, at most one CPU reply, one score update
```

## Testing Strategy

- Unit-test initial dimensions, first available landing row, illegal/full-column moves, turn order, and immutability.
- Exercise horizontal, vertical, and both diagonal wins for each color; verify non-winning near-lines and full-board draws; confirm a terminal game rejects further moves and restart clears only the active board.
- Test win-first and block-now decisions at all three difficulties. Validate legal moves and expected tactical decisions in fixed boards; use deterministic tie-breaking so tests are stable. Test search on an opening/midgame position with a generous runtime bound as a regression guard, not a flaky microbenchmark.
- Test persistence round trips for board, mode, difficulty and scores; reject unsupported version, malformed data, impossible disc counts/gravity/dual-winner board, invalid scores, and storage read/write exceptions without crashing. Derive turn and result from the restored board. Include a successful read followed by a throwing `setItem` and verify the adapter reports failure.
- Component tests verify rules/help is readable, column controls are named and usable by keyboard, occupied/full columns are communicated, the Red opening and each human/computer response happen once under Strict Mode, current player and win/draw are announced, post-terminal moves are blocked, and reset/mode/difficulty actions update state. Verify a later storage write failure shows a warning while play continues.
- Run axe-core on idle, active, and result views. Check mobile styles at 320px and 375px without horizontal board overflow; inspect reduced-motion behavior. Board cells expose row/column plus occupancy to assistive technology, while seven clearly labelled column-drop buttons provide the actionable interface.

## Boundaries

- **Always do:** Keep the board rules pure and shared by human and AI moves; prioritize tactical wins and blocks; make every column playable from a keyboard and touch; persist only versioned local game state; use the supplied visual reference for the board; respect reduced motion.
- **Ask first:** Online/matchmaking features, extra game variants, background music, remote score service, or a new board asset replacing the screenshot's design language.
- **Never do:** Allow illegal moves or moves after game end; claim network opponents; store credentials; add a backend; rely on color alone to communicate whose turn/result it is.

## Success Criteria

1. Rule tests cover both players' vertical, horizontal, and diagonal wins, draws, illegal actions, and terminal-state behavior.
2. Each AI difficulty can make a legal move, chooses immediate wins, and blocks immediate losses; depth values and evaluation/search behavior match the specification.
3. Active game, scores, mode, and difficulty survive refresh, while corrupt/incompatible storage recovers safely and a later failed save does not interrupt play.
4. The board remains playable at 320px, with no horizontal overflow; disc motion is short, nonblocking, and disabled for `prefers-reduced-motion: reduce`.
5. Screen-reader users can identify board positions, available column actions, turn, win/draw, and help text. All controls have keyboard focus, hover, and disabled states.
6. Direct navigation and refresh at `/games/connect-four` serve this game's entry point.

## Out of Scope (Deferred)

- Online play, accounts, cloud synchronization, replay sharing, tournament brackets, and remote leaderboards.
- Perfect-play Connect Four solving; Expert is a competent bounded-search opponent.
- Timers, timed modes, and game variants.

## Open Questions

- None. Difficulty names, search caps, board size, turn colors, AI seat, storage contents, and result rules are specified for review.
