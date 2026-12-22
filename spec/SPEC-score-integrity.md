# Spec Delta: Score identity and storage resilience — V2

**Status:** Approved for implementation. The user explicitly approved both match-ID/idempotency behavior and the Connect Four/Tic Tac Toe `.v2` storage-key migration.

## Objective

Make terminal score updates explicitly identifiable and idempotent across React Strict Mode, remounts, refresh, and repeated result processing. Ensure score, active match/result identity, and persisted state remain transactionally consistent. Preserve Hangman's approved match-only persistence and Memory's session-only behavior.

## Scope and applicability

- Score-bearing modules: Connect Four, Tic Tac Toe, and Rock, Paper, Scissors.
- Hangman persists a match but has no score; retain its approved match schema and clear-on-discard semantics. Its storage warning clears after a later successful save/clear.
- Memory has no persistent state and is excluded from storage and idempotency persistence tests.
- Rules remain module-local and pure; no backend or shared global score service is introduced.

## Match identity and idempotency

1. A score-bearing match/round receives a unique nonempty `matchId` when it begins. Production uses `crypto.randomUUID()`; tests inject a deterministic ID factory. Generate IDs in an explicit user-action/controller boundary, not during render, inside a reducer, or in replayable effects.
2. Terminal result transitions carry `matchId` and validated outcome. The pure transition accepts only the ID equal to the current state's active `matchId` and a nonterminal phase; it atomically marks that ID terminal. Any duplicate completion, completion after terminal state, or stale ID after a later match has begun is a no-op and cannot increment a score. The controller also consumes the active ID after first completion.
3. Match identity and score changes are applied in one immutable state transition. Persist the terminal match board/result and updated scoreboard in the same versioned document and a single `setItem` call where applicable. Loading a terminal document hydrates the already-updated scoreboard; hydration never replays its result.
4. Connect Four and Tic Tac Toe saved records store the current `matchId` plus terminal `lastResult` identity, sufficient to verify internal consistency. A new match receives a new ID; prior scores remain. **RPS is an explicit exception:** its click-to-result round is synchronous and has no resumable in-progress state, so `activeMatchId` exists only in the controller for that one transition and is not persisted. The completed ID is stored only in `lastRound.matchId` with the score. After refresh, the prior active ID no longer exists; a new player choice starts with a fresh ID, and a completion carrying an old ID is rejected. See the RPS spec and require tests for refresh/bootstrap and stale-ID no-op behavior.

## Storage versioning and migration

- RPS follows `SPEC-rock-paper-scissors.md`: key `neoncore.rps.v1`, schema version 1, with `lastRound.matchId` and all score/result data in the same record.
- **Approved migration:** Connect Four and Tic Tac Toe currently use `neoncore.connect-four.v1` and `neoncore.tic-tac-toe.v1` with schema version 1. Store the extended records as schema version 2 under `neoncore.connect-four.v2` and `neoncore.tic-tac-toe.v2`; never reinterpret a V1 record as V2. This leaves the old snapshot intact until the new record validates and writes successfully and gives the added identity/result fields an explicit schema boundary.
- On startup, first validate V2. If absent, independently validate the known V1 shape, then migrate safely to V2 with a newly generated `matchId`; preserve board/mode/difficulty/scores only when they pass existing legality checks. A valid V1 terminal board already has its score included and must not be rescored. A corrupt/unsupported record recovers to a fresh in-memory game and shows a nonblocking warning. Do not delete V1 until a V2 write succeeds; if migration/write fails, keep the valid in-memory state and report that it may not survive refresh.
- Version 2 Connect Four record: `{ version: 2, matchId, board, mode, difficulty, scores, lastResult }`, where `lastResult` is `null` for an active match or `{ matchId, outcome: 'red'|'yellow'|'draw' }` for a terminal board and must match the board outcome and current match ID.
- Version 2 Tic Tac Toe record: `{ version: 2, matchId, board, mode, scores, lastResult }`, where `lastResult` is `null` for an active match or `{ matchId, outcome: 'X'|'O'|'draw' }` for a terminal board and must match the board outcome/current match ID.
- Existing engine APIs and storage tests must be updated with injected ID factories; IDs are not security tokens.

## Failure contract

- Treat every browser storage record as untrusted; validate schema/version, match identity, board legality, score counters, terminal result consistency, modes, and settings before use.
- Catch `getItem`, `setItem`, and any `removeItem` errors. No read/write/removal exception may crash the page, block gameplay, roll back a legal move, or cause a duplicate score update.
- Show a concise nonblocking persistence notice when saved data is corrupt/unsupported or cannot be loaded/written. A successful subsequent write or clear removes the warning. If an applicable clear/removal fails and the old snapshot may return after refresh, say so explicitly.
- Clear/reset behavior is module-specific. Hangman exposes discard/clear actions; a failed clear does not block navigation and warns if discarded state could reappear. Connect Four **New round** and Tic Tac Toe **New game** persist a new active match and do not remove their records; no clear/remove behavior is required for them. RPS Reset Scores atomically writes a zero-score record preserving its selected variant and does not require `removeItem`; if an adapter actually uses removal as cleanup, it catches failure and follows the same warning rule.
- A later successful write always replaces the previous valid record atomically; do not write separate score and terminal-result keys.

## Testing requirements

- Unit tests for each score-bearing engine verify new nonempty IDs, ID factory injection, unique IDs for successive matches, terminal result identity, exactly-once score increment, repeated completion no-op, stale-ID rejection, immutability, and no score replay on hydration.
- Storage tests validate the approved keys/version schemas, current and terminal records, invalid/missing IDs/results/scores/boards, unsupported versions, and preservation of valid terminal scores without replay. Test V1-to-V2 migration, invalid legacy records, and failed/successful migration writes for both games.
- Simulate corrupt/unsupported data, `getItem`, `setItem`, and applicable `removeItem` failures; verify gameplay remains available, warnings appear accurately, and a later successful write/clear removes the warning.
- Component tests run under Strict Mode and simulate repeated events/remounts; verify result announcements and score changes occur once.

## Boundaries

- **Always:** Use pure idempotent score transitions; persist score with match/result identity atomically; validate all records; inject ID source in tests; keep warnings nonblocking and clear them after success.
- **Ask first:** Cross-device synchronization, cross-tab conflict resolution, score history, shared accounts, storage encryption, or changing reset/migration semantics.
- **Never:** Replay a terminal result during hydration, score from render/effect, silently trust legacy records, silently delete the only valid snapshot before replacement, or block local play on storage failure.

## Acceptance criteria

1. Duplicate/stale completion IDs never change scores, including under Strict Mode and remount testing.
2. Terminal result and updated scoreboard persist as one internally validated snapshot; hydration does not rescore.
3. Valid V1 Connect Four/Tic Tac Toe browser state migrates to the approved V2 schema without losing scores or replaying a terminal result; a failed V2 write retains the valid V1 snapshot and surfaces a nonblocking warning.
4. Corrupt/unsupported storage and read/write errors, plus applicable clear/remove errors, recover safely, announce appropriate warnings, and do not block play.
5. Memory remains session-only; Hangman remains match-persisted without adding a scoreboard.
