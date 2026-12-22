# Spec: NEONCORE Rock, Paper, Scissors — V1 (`rock-paper-scissors`)

**Status:** Approved for implementation as part of the V2 extension; depends on `foundation`.

## Objective

Add a client-only Rock, Paper, Scissors game at `/games/rock-paper-scissors`, played against the computer. Support standard Rock/Paper/Scissors and extended Rock/Paper/Scissors/Lizard/Spock (RPSLS), with cumulative wins, losses and draws persisted safely across refresh. Link from the lobby after the game and route pass their gates. Preserve all existing games, `/access`, shared navigation, and logo.

## Rules and score behavior

Each round accepts one player choice, obtains one independent computer choice, resolves one result from the canonical matrix, and finishes synchronously. A player win increments `playerWins`; computer win increments `computerWins`; draw increments `draws` and neither win counter. Each update occurs exactly once. **Play again** starts a fresh round and retains totals. **Reset scores** explicitly sets all totals to zero and clears the last result. Switching variants retains cumulative scores and clears `lastRound` so the previous variant's choice/result is not displayed as current. The selected variant is preserved through reset.

Standard matrix (player outcome):

| Player \ Computer | Rock | Paper | Scissors |
|---|---|---|---|
| Rock | Draw | Loss | Win |
| Paper | Win | Draw | Loss |
| Scissors | Loss | Win | Draw |

RPSLS matrix (player outcome):

| Player \ Computer | Rock | Paper | Scissors | Lizard | Spock |
|---|---|---|---|---|---|
| Rock | Draw | Loss | Win | Win | Loss |
| Paper | Win | Draw | Loss | Loss | Win |
| Scissors | Loss | Win | Draw | Win | Loss |
| Lizard | Loss | Win | Loss | Draw | Win |
| Spock | Win | Loss | Win | Loss | Draw |

The complete matrix is the only rules authority; rules text: Rock crushes Scissors and Lizard; Paper covers Rock and disproves Spock; Scissors cuts Paper and decapitates Lizard; Lizard eats Paper and poisons Spock; Spock smashes Scissors and vaporizes Rock. Tests cover every pairing and symmetry.

## Identity, RNG, and idempotency

Create a unique, nonempty `matchId` when a round begins. Use production `crypto.randomUUID()` and inject an ID factory for tests; ensure no duplicate ID is issued within the active session. Generate IDs and draw the computer action outside React render, reducer, or replayable effects. Keep the current `activeMatchId` in transient controller/game state. A round completion carries that ID; the transition accepts only the currently active ID and consumes it on first completion. `applyCompletedRound(state, round)` is a pure immutable transition: if there is no active match, the ID differs from `activeMatchId`, or the round is already terminal, return the state unchanged; otherwise validate legal choices/outcome, record `lastRound`, clear `activeMatchId`, and increment precisely one matching counter. This rejects duplicate events even after a later round has begun because the stale ID cannot equal the new active ID. Terminal reprocessing, including under Strict Mode/remount, cannot score twice. Completed result and scoreboard are persisted together in one record with one `setItem`.

Computer selection uses an injected RNG and one documented order per variant: `rock, paper, scissors` or `rock, paper, scissors, lizard, spock`. Map `Math.floor(random * actionCount)`. Reject nonfinite values and anything outside `[0,1)` before resolving or scoring a round; one accepted player selection uses exactly one random draw. Invalid RNG output shows a nonblocking error and leaves the round playable. Starting a fresh round after Play Again or a variant switch creates a new active ID through the explicit action/controller boundary. The controller may create this transient ID in the player-choice handler immediately before resolution; it does not require a separate visible/in-progress screen.

## Persistence contract

Exact key: `neoncore.rps.v1`; schema version 1:

```js
{
  version: 1,
  variant: 'standard' | 'rpsls',
  scores: { playerWins: 0, computerWins: 0, draws: 0 },
  lastRound: null | {
    matchId: 'non-empty unique id',
    playerChoice: 'rock' | 'paper' | 'scissors' | 'lizard' | 'spock',
    computerChoice: 'rock' | 'paper' | 'scissors' | 'lizard' | 'spock',
    outcome: 'win' | 'loss' | 'draw'
  }
}
```

Validate the root/object shape, exact schema version, supported variant, all three nonnegative safe-integer counters, and last-round object. Match ID must be nonempty/non-whitespace. Choices must be legal under the record variant, and `outcome` must match the canonical matrix. No record initializes Standard/zero/null without warning. Invalid JSON, unsupported version, missing fields, illegal choices, impossible outcome, or corrupt record recovers in memory to Standard/zero/null and displays a nonblocking warning. Never reinterpret an unsupported schema as V1. The persisted schema contains only completed rounds: after loading, restore the last completed score/result and set transient `activeMatchId` to absent; the next explicit choice begins with a fresh ID. Any result callback from before refresh is rejected because there is no matching active ID.

All read/write/remove errors are caught. A read failure uses in-memory defaults and warns. A successful game action remains applied if a write fails; tell the player it may not survive refresh. Warning remains until a later successful persistence action. Reset atomically writes a zero-score record retaining the selected variant and `lastRound: null`; if storage cleanup includes a removal attempt, catch its failure, do not block reset, and warn only while the durable outcome is uncertain. A successful subsequent write clears a prior warning. The reset UI never silently replays or rescores a prior `matchId`.

## Tech stack and structure

Use the existing React 19, Vite 6, Sass, Vitest, and static multipage setup; add no dependency. Keep canonical rules, validation, randomness, transition, and storage separate from UI. Suggested files:

```text
games/rock-paper-scissors/index.html
src/games/rock-paper-scissors/main.jsx
src/games/rock-paper-scissors/GamePage.jsx
src/games/rock-paper-scissors/game.js
src/games/rock-paper-scissors/storage.js
src/games/rock-paper-scissors/rock-paper-scissors.scss
src/games/rock-paper-scissors/game.test.js
src/games/rock-paper-scissors/storage.test.js
src/games/rock-paper-scissors/GamePage.test.jsx
src/games/rock-paper-scissors/GameEntry.test.jsx
```

Suggested pure functions: `getOutcome(variant, playerChoice, computerChoice)`, `chooseComputerAction(variant, rng)`, `validateRecord(value)`, `applyCompletedRound(state, round)`, `loadGameRecord(storage)`, `saveGameRecord(storage, state)`, and `resetGameRecord(storage, variant)`. Storage adapters return explicit success/warning values; never throw browser-storage exceptions into gameplay.

## Visual design, accessibility, and responsiveness

Reuse `SiteHeader`, logo and NEONCORE frame. Use the supplied dark navy/blue panel as a visual reference, with circular hand/action controls and distinct accent rings (yellow, cyan, blue, red, purple) adapted to NEONCORE. Exclude capture chrome. Show variant, current-round result, player/computer picks, cumulative wins/losses/draws, Play Again, Reset Scores, and accessible Rules disclosure/dialog. Each action has a visible label or accessible name. Selection and outcomes cannot rely on color alone.

All controls are semantic, keyboard-operable, with visible focus and distinct hover states. Use polite announcements for round choices/outcome/score exactly once; never announce renders repeatedly. Rules modal (if used) supports focus entry, Escape dismissal, focus restoration, and keyboard use. Warn unobtrusively without covering controls. Respect reduced motion. Verify contrast and minimum 320px width without horizontal overflow, plus intermediate mobile, tablet and desktop.

## Testing strategy

Run `npm test`, `npm run test:a11y`, `npm run build`, and updated route verification. Unit tests cover all 9 standard and 25 RPSLS combinations, all five RPSLS draws, win/loss reversal symmetry, canonical matrix validation, legal choices, safe RNG boundaries and invalid values, score changes exactly once, reset, variant change, immutability, IDs, and duplicate `matchId` no-op. Storage tests cover the exact key/schema, initial/default state, valid reload, malformed JSON, unsupported version, every invalid-field/matrix case, single-write atomic round+score, `getItem`/`setItem` failures, and `removeItem` failure only if the adapter actually uses removal; continued play/reset, nonblocking warnings and clearing after successful write. Refresh/bootstrap tests verify a completed score/result reloads without an active ID, a pre-refresh completion is rejected, and the next explicit choice creates a fresh ID. Component tests cover both modes, result display, Play Again retaining scores/new ID, reset and stale-result rejection (including after a later round begins), variant policy, warnings, accessible keyboard operation, live announcements, and reduced motion. Direct route and lobby navigation tests protect existing routes and `/access`.

Serve `dist/` with a static directory server configured without SPA fallback. Verify direct requests and refresh for every route, trailing-slash requests, ordinary links, and local assets. Do not treat Vite dev fallback as proof of production routing. Verify the actual Webdev-host behavior only if publication is separately authorized; this project's explicit no-publish constraint remains in force.

## Boundaries

- **Always:** Use canonical matrices; injected RNG/ID factory; exact versioned key/schema; validate loaded data; score via pure idempotent match transition; persist result and score together; catch storage failures; keep play usable; use existing shell.
- **Ask first:** New dependencies, backend/network/auth, score history, another variant, changes to storage key/schema, or changes to score/variant/reset semantics.
- **Never:** Score from render/effect; double-count duplicate match IDs; persist result and score separately; trust unvalidated browser storage; let RNG or storage failure block play; break other routes or `/access`.

## Success criteria

1. Direct route, refresh, lobby link and both variants work with the matrix above.
2. Every pairing, score outcome, tie, replay, reset and change-variant case is covered independently.
3. Match ID and pure transition guarantee no duplicate score; last result and updated scores share a single saved record.
4. Valid score record survives refresh; invalid/outdated data recovers; storage failures never block gameplay and warnings behave as specified.
5. Keyboard, screen reader, contrast, reduced motion and 320px checks pass.
6. Existing games, `/access`, shared header/logo, no-backend/no-network architecture remain unchanged.

## Deferred

Online multiplayer, account-linked scores, remote leaderboard, cross-device/cross-tab synchronization, score history beyond `lastRound`, sound, extra variants, and custom themes.

## Open questions

None. Variant-score retention, clearing the last result on variant change, reset behavior, warning lifecycle, ID injection, RNG boundaries and V1 schema are defined above.
