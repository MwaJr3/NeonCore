# NEONCORE V2 Extension Plan — Memory and Rock, Paper, Scissors

**Status:** Approved for implementation, including the Connect Four and Tic Tac Toe `.v2` storage-key migration.

**Goal:** Add Memory at `/games/memory` and Rock, Paper, Scissors at `/games/rock-paper-scissors`, link both from the existing lobby, strengthen score idempotency/storage validation where required, preserve the original three games and `/access`, and safely merge the verified update to `MwaJr3/NeonCore`.

**Architecture:** The delivered static React/Vite multipage site remains client-only. Each game has pure rules/transitions and feature-local persistence where specified. Memory is session-only; RPS persists wins/losses/draws; C4/TTT gain explicit match IDs, idempotency, and the user-approved `.v2` key/schema migration. No backend, online play, account changes, new dependencies, or publishing is in scope.

**Specification set:** [Capability map](../spec/capability-map.md), [Memory](../spec/SPEC-memory-game.md), [RPS](../spec/SPEC-rock-paper-scissors.md), [score integrity delta](../spec/SPEC-score-integrity.md), plus the retained [Connect Four](../spec/SPEC-connect-four.md), [Tic Tac Toe](../spec/SPEC-tic-tac-toe.md), [Hangman](../spec/SPEC-hangman.md), and [game lobby](../spec/SPEC-game-lobby.md) contracts.

## Global constraints

- Complete architecture has seven modules: foundation, five independent game modules, and game-lobby. The three original games and `/access` remain.
- Routes: `/`, `/games/connect-four`, `/games/tic-tac-toe`, `/games/hangman`, `/games/memory`, `/games/rock-paper-scissors`, and `/access`.
- Keep React/Vite/Sass/Vitest versions and scripts; add no package dependency. Preserve the Webdev-managed `origin`. Do not publish the Webdev site.
- Memory is solo or 2–4 local hot-seat players; board 4×4/6×6; numbers/icons; 700ms mismatch; session-only state.
- RPS/RPSLS uses canonical matrices, one injected RNG draw and unique injected match ID per round; persist one validated `{ version:1, variant, scores, lastRound }` record at `neoncore.rps.v1`.
- C4/TTT match-ID/idempotency behavior follows `SPEC-score-integrity.md`. The user approved migration to `.v2` keys and schemas, with validated V1 migration and no terminal-score replay. Hangman remains under its approved key/schema.
- All five games support keyboard operation, visible focus/hover, meaningful names and result announcements, reduced motion, and no overflow at 320px; verify intermediate mobile, tablet, and desktop.
- Browser storage is untrusted. Catch read/write/remove errors. Storage failure never blocks play. A successful later write/clear clears a persistence warning.
- Test pure rules separately from UI. Use injectable RNG and ID factories. Do not draw RNG, generate IDs, make AI moves, or award scores from render/replayed effects.

## Tasks and gates

### T23 — Implement Memory deck, shuffle, and pure transitions
**Files:** `src/games/memory/game.js`, `game.test.js`.
- Implement validated setup config, 8/18-pair decks, local icon/number faces, Fisher–Yates copy-shuffle, immutable pick/match/mismatch-resolution/completion transitions, attempts and winner/tie derivation.
- Inject RNG and reject non-finite/out-of-range values; stale mismatch resolutions and illegal picks are no-ops.
- Test all rule cases, deterministic order, input non-mutation, pair multiplicity and invalid actions.
**Gate:** Pure engine tests pass independently of React/timers.

### T24 — Build Memory setup, play board, and results
**Files:** `src/games/memory/MemoryPage.jsx`, `MemorySetup.jsx`, `MemoryBoard.jsx`, `memory.scss`, `MemoryPage.test.jsx` (keep any additional components consolidated if needed to remain within a focused task).
- Add solo/hot-seat setup, 2–4 player selection, number/icon theme, 4×4/6×6 grid, Player 1–4 scoreboard, 700ms mismatch lockout, attempt/time metrics for solo, winner/tie for multiplayer, replay/setup return.
- Timer/mismatch behavior belongs to a controller and is tested with controlled timers; keyboard, screen-reader and reduced-motion requirements follow the spec.
**Gate:** Flow, keyboard and representative axe tests pass; 320px has no horizontal overflow.

### T25 — Register the Memory entry
**Files:** `games/memory/index.html`, `src/games/memory/main.jsx`, `src/games/memory/GameEntry.test.jsx`.
- Create a semantic page shell and bootstrap using shared site conventions; ensure direct and refresh behavior is supported by the static multi-entry build.
**Gate:** Memory entry tests and production build pass.

### T26 — Implement RPS/RPSLS matrices, RNG and pure match transitions
**Files:** `src/games/rock-paper-scissors/game.js`, `game.test.js`.
- Implement complete canonical 3×3 and 5×5 matrices, stable choice order, injectable RNG, injected unique ID factory, active-round ID-bound pure score transition/idempotency and score reset/variant rules. Active IDs are transient; after refresh there is no active round ID until the next explicit player choice, which receives a fresh ID.
- Test all 34 pairings, symmetry, every draw, invalid RNG, duplicate/stale IDs (including after a later round starts and a pre-refresh completion after bootstrap), score increment exactly once, and immutability.
**Gate:** All pure rule and transition tests pass.

### T27 — Implement and test RPS persisted score record
**Files:** `src/games/rock-paper-scissors/storage.js`, `storage.test.js`.
- Add `neoncore.rps.v1` schema validation, atomic round+score snapshot, default/corrupt recovery, explicit zero-score reset, and no-throw read/write/removal adapter behavior if removal is used.
- Test exact serialization, all invalid fields/matrix states, storage failures and warning recovery.
**Gate:** Valid state round-trips; all storage failure paths are nonblocking and tested.

### T28 — Build RPS/RPSLS UI
**Files:** `src/games/rock-paper-scissors/GamePage.jsx`, `rock-paper-scissors.scss`, `GamePage.test.jsx` (add at most two focused choice/rules subcomponents).
- Add variant selector, action buttons, outcome, cumulative scoreboard, Play Again, Reset Scores, accessible Rules, storage/RNG warnings and live announcements.
- Verify keyboard use, no double completion under Strict Mode, reduced motion and 320px layout.
**Gate:** UI/axe tests pass and a full round/reset flow works without storage.

### T29 — Register the RPS entry
**Files:** `games/rock-paper-scissors/index.html`, `src/games/rock-paper-scissors/main.jsx`, `src/games/rock-paper-scissors/GameEntry.test.jsx`.
- Add semantic route shell and feature bootstrap.
**Gate:** RPS entry test and production build pass.

### T30 — Add explicit match IDs for Connect Four and migrate storage to V2
**Files:** Connect Four `game.js`, `storage.js`, `game.test.js`, `storage.test.js`.
- Add active `matchId`, result identity and exactly-once pure transition. Recover corrupt/unsupported data with a nonblocking warning and clear that warning after a later successful save. Use the approved `.v2` key/schema and migrate known V1 snapshots safely; preserve valid scores and avoid terminal replay.
- Test unique IDs, stale/duplicate result, corruption/read warnings, valid and invalid V1 migration, migration write failure/recovery, read/write failures and warning clearing after success.
**Gate:** Existing Connect Four behavior, idempotency, and approved V1-to-V2 migration tests pass.

### T31 — Add explicit match IDs for Tic Tac Toe and migrate storage to V2
**Files:** Tic Tac Toe `game.js`, `storage.js`, `game.test.js`, `storage.test.js`.
- Add active `matchId` and result identity. Recover corrupt/unsupported data with a nonblocking warning and clear that warning after a later successful save. Use the approved `.v2` key/schema and migrate known V1 snapshots safely; preserve minimax and terminal scores without replay.
- Test duplicates, stale results, corruption/read warnings, valid and invalid V1 migration, migration write failure/recovery, read/write failures and no score replay.
**Gate:** Existing exhaustive AI and game tests plus storage/idempotency and approved V1-to-V2 migration tests pass.

### T32 — Clear Hangman storage warnings after successful recovery
**Files:** `src/games/hangman/GamePage.jsx`, `src/games/hangman/GamePage.test.jsx`.
- A successful later save already clears its persistence warning; also clear a stale load/persistence warning after `clearGameState()` succeeds. A failed clear must keep a nonblocking notice that the old match may reappear; navigation must remain available.
- Test successful clear after an earlier load/read warning, failed clear, and subsequent successful save/clear warning recovery. Do not change Hangman's key or record schema.
**Gate:** Existing Hangman persistence behavior and warning-recovery tests pass without altering its approved schema.

### T33 — Integrate both games into the lobby
**Files:** `src/lobby/LobbyPage.jsx`, `src/lobby/LobbyPage.test.jsx`, `src/components/SiteHeader.jsx`, and a focused `SiteHeader` test only if needed.
- Add both launcher cards and navigation links. Preserve `/access`, all current game links, anchor navigation, and current-route semantics.
**Gate:** Lobby shows five games; accessible navigation tests pass.

### T34 — Register all seven static routes and strict route smoke test
**Files:** `vite.config.js`, `manus-routes.json`, `public/manus-routes.json`, `scripts/smoke-routes.mjs` (and existing `package.json` route script only if required).
- Register both new direct-entry pages in Vite and both route manifests. Change route smoke verification to serve actual `dist/` files and directory `index.html` only, with no SPA fallback; confirm unknown paths return 404.
- Check each route directly and with/without trailing slash, refresh, ordinary navigation, and every local asset reference. Test a configured subpath base when the intended host is GitHub Pages.
**Gate:** Seven explicit routes pass strict built-output smoke checks; unknown route is not rewritten to the lobby.

### T35 — Reconcile requirements, architecture and delivery documentation
**Files:** `requirements.md`, `architecture.md`, `spec/SPEC-game-lobby.md`, `tasks/plan.md`, `tasks/todo.md`, `tasks/verification-memory-rps.md`, and delivery notes only if needed.
- Record the seven-module map, seven routes, Memory session-only scope, RPS persistence contract, C4/TTT migration proposal and exact verification procedure. Keep historical V1 completion status accurate; do not mark V2 tasks complete before their gates pass.
- Retain the no-publish constraint and state that host-specific behavior remains unverified unless separately approved.
**Gate:** Documentation, specs, implementation and task state agree without adding features beyond scope.

### T36 — Run integrated verification
**Files:** Code/test fixes only when a test or review finding provides evidence.
- Follow [the verification procedure](verification-memory-rps.md), including clean install, full tests, accessibility, build, strict static routes, direct/refresh/navigation flows, responsive checks, existing game and `/access` regressions, storage failure coverage, and diff hygiene.
- Do not publish the Webdev site. Record blocked live-host verification explicitly.
**Gate:** All local gates pass; the actual public-host check is either separately authorized and completed or remains explicitly pending.

### T37 — Obtain an independent integrated review
**Files:** Review findings and narrowly scoped fixes only.
- Request a fresh blocker-focused review of the full diff, all five game contracts, ID/migration behavior, browser-storage failures, route/refresh behavior, accessibility, responsive layouts, `/access`, and scope. Fix only evidenced findings and rerun affected checks plus the full suite.
**Gate:** Zero unresolved blockers; full verification remains green.

### T38 — Safely deliver to GitHub
**Files:** Feature branch/PR only; preserve managed `origin`.
- Inspect current `MwaJr3/NeonCore` default branch, tree, permissions, and branch protection before branching. The previous source SHA-1/GitHub SHA-256 format difference must be handled using the already-verified conversion/transfer approach; do not rewrite managed `origin` or force-push.
- Use a short-lived feature branch from the target default branch and a normal push; create/merge through the repository's safe PR procedure. Stop if checks/permissions/protection prevent a safe merge.
- After merge, verify default-branch commit and exact project tree, clean/consistent source and remote state, then rerun production build, tests, and static-route verification against the merged tree. Do not publish the Webdev site.
**Gate:** Verified extension is merged on GitHub default branch; Webdev publish remains untouched.

## Dependency graph

```text
Existing foundation + three shipped games
  ├─ Memory rules (T23) → Memory UI (T24) → Memory entry (T25) ┐
  ├─ RPS rules (T26) → RPS storage (T27) → RPS UI (T28) → entry (T29) ├─
  ├─ C4 idempotency / optional migration (T30) ────────────────────┤
  ├─ TTT idempotency / optional migration (T31) ───────────────────┤
  ├─ Hangman warning recovery (T32) ──────────────────────────────┤
                                                                    └─ lobby integration (T33)
                                                                         → strict static routes (T34)
                                                                         → docs/procedure (T35)
                                                                         → integrated verification (T36)
                                                                         → independent review (T37)
                                                                         → safe GitHub merge (T38)
```

Memory and RPS core lanes can proceed independently after package approval. Hangman warning recovery and C4/TTT idempotency proceed as focused parallel work; lobby integration waits for both new games and all persistence work. Route registration, docs, integrated verification, review, and GitHub delivery then proceed in order.
