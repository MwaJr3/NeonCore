# Spec: NEONCORE Memory — V1 (`memory-game`)

**Status:** Approved for implementation as part of the V2 extension; depends on `foundation`.

## Objective

Add a responsive, keyboard-accessible Memory game at `/games/memory`, linked from the NEONCORE lobby after the route and gameplay pass their gates. Support Solo and local hot-seat games with 2–4 players, numbers or icons, and 4×4 or 6×6 boards. Preserve all existing games, `/access`, shared navigation, and the NEONCORE identity.

## Assumptions and configuration

| Setting | Options | Default |
|---|---|---|
| Mode | Solo; local hot-seat | Solo |
| Players | 2, 3, or 4; visible only in hot-seat | 2 |
| Tile theme | Numbers; Icons | Numbers |
| Board | 4×4 (8 pairs); 6×6 (18 pairs) | 4×4 |

Use fixed labels Player 1–Player 4; no player-name fields. Only configured players are shown. Numbers are `1..pairCount`, each appearing twice. Icons are bundled locally or inline; never fetch icons remotely. Player-count configuration is irrelevant in Solo mode. Refresh starts a new default setup; no board, score, timer, or setting is persisted.

## Rules and transitions

Starting creates two tiles per pair and shuffles them. One turn consists of two valid selections of distinct, unrevealed, unclaimed tiles. A claimed tile cannot be selected again.

- Matching pair: leave both tiles revealed and claimed, add one pair to the active player's count, and let that player take another turn.
- Mismatch: reveal both tiles for exactly 700 ms, then hide them and pass the turn in hot-seat mode. Solo keeps the same player. During the delay, reject all selections, including keyboard activations; resolving the timeout is an explicit transition.
- One attempt is exactly two valid tile selections. Attempts increment when the second tile is selected, whether the pair matches or not.
- Multiplayer ends when all pairs are claimed. The player with the most pairs wins; tied leaders produce a draw, and all tied players are identified.
- Solo ends when all pairs are claimed. Show attempts and elapsed time only; do not invent points or a winner. The timer starts on the first valid selection, includes mismatch reveal time, and stops at completion. Format as `m:ss`; under one elapsed second displays `0:00`.
- Results provide **Play again** (fresh independent shuffle, same config) and **Back to setup**. Back to setup resets the session. No state survives refresh.

## Randomness contract

Implement Fisher–Yates over a copied deck, without mutating its input. Accept an injected random source; validate each consumed value as a finite number in `[0,1)`, otherwise throw `RangeError`. Production passes `Math.random`; tests inject fixed sequences. Verify shuffled output remains a permutation with exactly two of each pair key, and verify deterministic output and invalid-source behavior.

## State and code boundaries

Keep deck generation, shuffle, selection validity, match resolution, turn advancement, score calculation, completion, and result calculation pure and separate from React, DOM, timers, and storage. Timer scheduling/cancellation belongs to the UI/controller; stale timeout actions must be harmless if state has changed. Derive winners and draw from pair counts. Suggested state:

```js
{
  config: { mode: 'solo' | 'hot-seat', playerCount: 2 | 3 | 4, theme: 'numbers' | 'icons', boardSize: 4 | 6 },
  tiles: [{ id, pairKey, face }],
  phase: 'playing' | 'mismatch' | 'complete',
  activePlayerIndex: 0,
  faceUpTileIds: [],
  matchedTileIds: [],
  pairsByPlayer: [],
  attempts: 0
}
```

Tile IDs are unique within a board; a pair shares a pair key. No more than two tiles are face up. Create, shuffle, and rule functions receive injectable randomness and never reference browser globals.

## Visual and project structure

Follow React 19, Vite 6, Sass, Vitest and existing multipage route conventions; add no dependencies. Reuse the shared `SiteHeader`; keep Sass scoped to Memory. Suggested files:

```text
games/memory/index.html
src/games/memory/main.jsx
src/games/memory/MemoryPage.jsx
src/games/memory/MemorySetup.jsx
src/games/memory/MemoryBoard.jsx
src/games/memory/MemoryTile.jsx
src/games/memory/MemoryResults.jsx
src/games/memory/game.js
src/games/memory/memory.scss
src/games/memory/game.test.js
src/games/memory/MemoryPage.test.jsx
src/games/memory/GameEntry.test.jsx
```

The uploaded Memory reference shows configuration, board, scoreboard, and completion views. Exclude browser/challenge chrome and adapt its information hierarchy to the existing NEONCORE shell and design tokens. Show active player and pair totals in hot-seat play; visually/programmatically distinguish matched tiles from hidden tiles and temporary mismatch reveals.

## Accessibility and responsive behavior

Use labeled native controls and semantic buttons for tiles and actions. Tiles have meaningful accessible names including position and hidden/revealed/matched state. Provide a logical focus order, persistent visible focus and distinct hover, clear active-player text, and polite announcements for matches, mismatches, turn changes, completion, and outcome without announcing every render or timer tick. Match and result information must not rely on color alone. Keep controls touch-friendly (44×44 CSS px where feasible). Verify no horizontal overflow at 320 CSS px, intermediate mobile widths, tablet, and desktop. Respect `prefers-reduced-motion`; game rules must not depend on animation completion.

## Testing strategy

Run the repository's existing `npm test`, `npm run test:a11y`, `npm run build`, and updated production route verification. Unit-test 8- and 18-pair deck counts, exact multiplicity, Fisher–Yates deterministic and non-mutating behavior, invalid RNG values (negative, 1, `NaN`, infinities), valid/invalid picks, duplicate selections, matching/claiming, attempts, mismatch lockout and timer resolution, multiplayer turn changes, Solo same-player continuation, completion, winner/draw and ties. UI tests cover defaults and every configuration, player selector visibility, tile interactions, controlled mismatch timers/lockout, scoreboard/active turn, Solo time/attempts, multiplayer results, replay/back-to-setup, announcements, keyboard-only play, and focus. Add 320px and reduced-motion checks. No storage tests are required.

The production build must be served by a static server without SPA fallback; test direct request, reload, trailing-slash behavior, and ordinary lobby navigation for this route. Verify other routes still render.

## Boundaries

- **Always:** Local-only game; fixed player labels; pure logic; injected and validated RNG; keyboard access; accessible announcements; session-only state; responsive Sass; reuse existing identity.
- **Ask first:** Online play, persistence, player-name entry, score systems for Solo, extra board sizes, timer/mismatch customization, remote assets, dependencies, or changes to shared navigation beyond the approved integration.
- **Never:** Add backend/network calls; allow a third tile during a mismatch; permit duplicate/claimed tile picks; store scores or game state; use color as the only status; break existing routes or `/access`.

## Success criteria

1. `/games/memory` direct navigation and refresh show default setup; each supported configuration starts a correctly paired game.
2. Pair, attempt, mismatch, turn, timer, end-state, tie, replay and setup-return behaviors match these rules.
3. Shuffle is deterministic under tests, injectable, non-mutating, and rejects invalid random values.
4. Setup, play and results are keyboard operable and screen-reader status is meaningful; reduced motion and 320px layouts pass.
5. Lobby navigation works after integration; existing routes, account flow, header and logo remain unchanged.
6. No backend, network request, localStorage persistence, or new dependency is added.

## Deferred

Online multiplayer, persistence, accounts, scores beyond current-match pair counts, player-name entry, difficulty, custom decks/board sizes, audio, haptics, and cross-device play.

## Open questions

None. Defaults, mismatch delay, solo timing, scoring, session-only refresh behavior, and icon sourcing are fixed above.
