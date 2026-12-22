# Capability Map: NEONCORE Local Game Hub

**Status:** Existing five-module V1 is delivered. The seven-module V2 extension is approved for implementation, including the Connect Four and Tic Tac Toe `.v2` storage-key migration.

## Complete architecture: seven modules

| Module id | Responsibility | Depends on |
|---|---|---|
| `foundation` | React + Sass + Vite multipage build, shared accessible UI, static routes, and preserved account flow at `/access`. | — |
| `connect-four` | Standard Connect Four rules, local human/computer play, bounded difficulty tiers, accessible responsive board, and validated browser-persisted match/scores. | `foundation` |
| `tic-tac-toe` | Local two-player and optimal computer play, accessible responsive board, and validated browser-persisted match/scores. | `foundation` |
| `hangman` | Category-based local word play, keyboard input, pause/resume/result actions, and validated browser-persisted match. | `foundation` |
| `memory-game` | Solo or 2–4 local hot-seat Memory with number/icon themes, 4×4/6×6 boards, deterministic-testable shuffle, and session-only attempts/scores/time. | `foundation` |
| `rock-paper-scissors` | Local RPS or RPSLS against the computer, canonical outcome matrices, injectable random selection, and validated persisted wins/losses/draws. | `foundation` |
| `game-lobby` | NEONCORE landing page at `/` with real links to all five games and the preserved account experience. | `foundation`, `connect-four`, `tic-tac-toe`, `hangman`, `memory-game`, `rock-paper-scissors` |

**Build order:** `foundation` → five independent game modules → `game-lobby` integration → integrated verification/review → safe GitHub delivery. The existing three game lanes are complete; the two new game lanes are independent of each other and integrate into the existing lobby only after each direct route is verified.

## Route inventory

- `/` — NEONCORE game lobby
- `/games/connect-four`
- `/games/tic-tac-toe`
- `/games/hangman`
- `/games/memory`
- `/games/rock-paper-scissors`
- `/access` — preserved account experience

All routes must work by direct request, refresh, and ordinary link navigation from a static multipage build. The production build will also be tested with a static directory server that does not provide an SPA fallback. The Webdev-managed live site must not be published without explicit authorization; host-specific behavior remains unverified if no publish is approved.

## Memory Game decisions

1. Setup: Solo or local hot-seat; player count 2–4 only in hot-seat mode; numbers or locally bundled/inline icons; board 4×4 (8 pairs) or 6×6 (18 pairs). Default Solo, Numbers, 4×4, and two players when hot-seat is selected. Names are Player 1 through Player 4; no name-entry UI.
2. Successful pair: award one pair to the active player and let that player continue. Mismatch: reveal for 700 ms, reject all new picks during that interval, then conceal and pass the turn in multiplayer; Solo retains the turn.
3. Multiplayer ends when all pairs are claimed; highest pair count wins; tied high scores are a draw. Solo records attempts (one attempt is two valid selections) and elapsed time starting on first selection and stopping on completion; no arbitrary points.
4. Replay uses a fresh shuffle with the same configuration; Back to Setup returns to configuration. Refresh starts at default setup; Memory has no persistence contract.
5. Shuffle is Fisher–Yates, accepts an injected random source, validates each consumed value as finite and in `[0,1)`, and does not mutate the input deck.

## Rock, Paper, Scissors decisions

1. Standard mode is Rock/Paper/Scissors. Extended mode is Rock/Paper/Scissors/Lizard/Spock. Each player choice is compared with one independently chosen computer action.
2. Wins, losses, and draws increment only their corresponding counter; draws do not increment a win. Play Again preserves totals; Reset Scores explicitly clears totals and the last result. Switching variants preserves totals and clears the displayed last result.
3. Persist under `neoncore.rps.v1`, schema version 1: `{ version: 1, variant, scores: { playerWins, computerWins, draws }, lastRound: null | { matchId, playerChoice, computerChoice, outcome } }`. Validate all fields and matrix-consistency on load; recover corrupt/unsupported data to standard/zero scores with a nonblocking notice.
4. Each round gets a unique ID from an injected ID factory in tests and `crypto.randomUUID()` in production. Generate ID and random computer choice outside React render/reducer/effect replay. A pure completed-round transition is idempotent for the current `matchId`; persist last result and changed score together in one record/write.
5. Random selection uses a stable choice order and a validated injectable RNG in `[0,1)`. RPSLS uses one canonical complete 5×5 outcome matrix and tests every pairing.
6. Storage access failures never block play/reset. Nonblocking warnings remain until a later successful write/reset; a failed reset must explain that saved scores could return after refresh. Reset uses a single zero-score V1 snapshot and does not require removing the record; if cleanup ever uses `removeItem`, failure is caught and reported.

## Cross-cutting requirements

- Preserve the delivered logo, three existing game routes, shared header, `/access` form IDs/names, validation, privacy behavior, legal dialog, and local-only submit behavior.
- All five games support keyboard operation, visible focus/hover states, meaningful accessible names, appropriate result announcements, reduced-motion preferences, and mobile-first layouts verified at 320px, intermediate mobile sizes, tablet, and desktop.
- Keep rules/state transitions separate from React presentation. Use injectable randomness for shuffles and computer choices. Treat localStorage as untrusted input and validate every record.
- Score-bearing games identify each match and update scores idempotently in pure transitions. Keep match outcome and updated scoreboard in one persisted document/write where practical. Memory is session-only and has no storage tests.
- The user approved moving Connect Four and Tic Tac Toe records from `.v1` to `.v2` keys. Migrate only validated V1 snapshots, preserve completed scores without replaying terminal results, and retain the old record until the V2 write succeeds. See [score-integrity delta](SPEC-score-integrity.md).
- Test game rules independently from UI and test storage failures independently from game logic. Verify the flow into, through, and out of every game without regressions to other routes.
- No backend, online matchmaking, account-linked scores, remote assets, telemetry, or new dependency is in scope.

## Existing approved game scope retained

Connect Four remains 7×6, Red opens, and local/human-Yellow-vs-computer-Red modes use Casual/Standard/Expert bounded AI. Tic Tac Toe remains 3×3 with never-losing minimax. Hangman retains the approved six categories, at least 12 local words each, eight-wrong limit, keyboard entry, pause persistence, strict saved-state validation, and best-effort clear behavior. The corresponding existing module specs remain authoritative.

## Design and visual references

The uploaded Memory and RPS screenshots are game-surface references for setup, board, score, selection, rules, and results. Ignore browser/challenge-page chrome. Adapt the surfaces to NEONCORE's existing visual identity and responsive shared shell; do not replace the logo or copy capture overlays.

## Delivery safeguards

Preserve the Webdev-managed `origin`, do not publish the Webdev site, and use a separate GitHub target workflow. Inspect the current GitHub target/default branch before delivery, never force-push, and follow safe branch/PR merge procedures. After merge, verify the target default-branch tree and commit, working-tree/remote consistency, and final production build/tests. Webdev host-specific routing remains explicitly unverified unless the user authorizes publication.
