# NEONCORE Game Hub — Task Tracker

The original five-module V1 map, specifications, plan, implementation, review, and GitHub delivery are complete. The approved seven-module V2 extension, including the C4/TTT `.v2` storage-key migration, is tracked below. Update V2 checkboxes only after their specified gate passes.

## Foundation (`foundation`)

- [x] T1: Pin React, Vite, Sass, and test runners — [plan](plan.md#task-1-pin-react-vite-sass-and-test-runners)
- [x] T2: Preserve the existing account experience at `/access` — [plan](plan.md#task-2-preserve-the-existing-account-experience-at-access)
- [x] T3: Add the React root and shared Sass base — [plan](plan.md#task-3-add-the-react-root-and-shared-sass-base)
- [x] T4: Build the shared NEONCORE header — [plan](plan.md#task-4-build-the-shared-neoncore-header)
- [x] T5: Register the three game route entries — [plan](plan.md#task-5-register-the-three-game-route-entries)

## Connect Four (`connect-four`)

- [x] T6: Implement Connect Four rules, AI, and pure match transitions — [plan](plan.md#task-6-implement-connect-four-rules-ai-and-pure-match-transitions)
- [x] T7: Persist Connect Four state safely — [plan](plan.md#task-7-persist-connect-four-state-safely)
- [x] T8: Build the accessible Connect Four interface — [plan](plan.md#task-8-build-the-accessible-connect-four-interface)
- [x] T9: Wire Connect Four's direct route — [plan](plan.md#task-9-wire-connect-fours-direct-route)

## Tic Tac Toe (`tic-tac-toe`)

- [x] T10: Implement Tic Tac Toe rules, optimal AI, and pure match transitions — [plan](plan.md#task-10-implement-tic-tac-toe-rules-optimal-ai-and-pure-match-transitions)
- [x] T11: Persist Tic Tac Toe state safely — [plan](plan.md#task-11-persist-tic-tac-toe-state-safely)
- [x] T12: Build the accessible Tic Tac Toe interface — [plan](plan.md#task-12-build-the-accessible-tic-tac-toe-interface)
- [x] T13: Wire Tic Tac Toe's direct route — [plan](plan.md#task-13-wire-tic-tac-toes-direct-route)

## Hangman (`hangman`)

- [x] T14: Validate Hangman dictionaries and implement pure rules — [plan](plan.md#task-14-validate-hangman-dictionaries-and-implement-pure-rules)
- [x] T15: Persist and clear Hangman matches safely — [plan](plan.md#task-15-persist-and-clear-hangman-matches-safely)
- [x] T16: Build the accessible Hangman flow and interface — [plan](plan.md#task-16-build-the-accessible-hangman-flow-and-interface)
- [x] T17: Wire Hangman's direct route — [plan](plan.md#task-17-wire-hangmans-direct-route)

## Integration and delivery

- [x] T18: Integrate the three-game lobby — [plan](plan.md#task-18-integrate-the-three-game-lobby)
- [x] T19: Reconcile requirements and architecture documentation — [plan](plan.md#task-19-reconcile-requirements-and-architecture-documentation)
- [x] T20: Run integrated application verification — [plan](plan.md#task-20-run-integrated-application-verification)
- [x] T21: Obtain independent integrated review — [plan](plan.md#task-21-obtain-independent-integrated-review)
- [x] T22: Deliver safely to the requested GitHub repository — [plan](plan.md#task-22-deliver-safely-to-the-requested-github-repository)

Verification note: the fresh clean install and full suite/build/route checks passed. The follow-up independent review confirmed the missing assets are fixed; no blocker remained. Five routes were checked through Vite Preview and a generic static directory server. GitHub `MwaJr3/NeonCore` was initially empty, so the verified project was pushed to initialize its default `main` branch; there was no existing branch or work to merge. The Webdev site was not published, so its live host-specific route behavior remains untested by design. See [delivery and review notes](delivery-notes.md).

## V2 extension — Memory and Rock, Paper, Scissors

Review documents: [capability map](../spec/capability-map.md), [Memory spec](../spec/SPEC-memory-game.md), [RPS spec](../spec/SPEC-rock-paper-scissors.md), [lobby contract](../spec/SPEC-game-lobby.md), [score-integrity delta](../spec/SPEC-score-integrity.md), [implementation plan](plan-memory-rps.md), and [verification procedure](verification-memory-rps.md).

- [x] T23: Implement Memory deck, shuffle, and pure transitions — [plan](plan-memory-rps.md#t23--implement-memory-deck-shuffle-and-pure-transitions)
- [x] T24: Build the accessible Memory setup, board, and results — [plan](plan-memory-rps.md#t24--build-accessible-memory-setup-play-board-and-results)
- [x] T25: Register the Memory route entry — [plan](plan-memory-rps.md#t25--register-the-memory-entry)
- [x] T26: Implement RPS/RPSLS matrices, RNG, IDs, and transitions — [plan](plan-memory-rps.md#t26--implement-rpsrpsls-matrices-rng-and-pure-match-transitions)
- [x] T27: Implement RPS persistence and storage-failure handling — [plan](plan-memory-rps.md#t27--implement-and-test-rps-persisted-score-record)
- [x] T28: Build the accessible RPS/RPSLS interface — [plan](plan-memory-rps.md#t28--build-rpsrpsls-ui)
- [x] T29: Register the RPS route entry — [plan](plan-memory-rps.md#t29--register-the-rps-entry)
- [x] T30: Add Connect Four match IDs and the approved `.v2` key migration — [plan](plan-memory-rps.md#t30--add-explicit-match-ids-for-connect-four-and-migrate-storage-to-v2)
- [x] T31: Add Tic Tac Toe match IDs and the approved `.v2` key migration — [plan](plan-memory-rps.md#t31--add-explicit-match-ids-for-tic-tac-toe-and-migrate-storage-to-v2)
- [x] T32: Clear Hangman storage warnings after successful recovery — [plan](plan-memory-rps.md#t32--clear-hangman-storage-warnings-after-successful-recovery)
- [x] T33: Integrate both games into the lobby — [plan](plan-memory-rps.md#t33--integrate-both-games-into-the-lobby)
- [x] T34: Register all seven routes and strict static route smoke test — [plan](plan-memory-rps.md#t34--register-all-seven-static-routes-and-strict-route-smoke-test)
- [x] T35: Reconcile requirements, architecture and delivery documentation — [plan](plan-memory-rps.md#t35--reconcile-requirements-architecture-and-delivery-documentation)
- [x] T36: Run integrated verification — [plan](plan-memory-rps.md#t36--run-integrated-verification)
- [x] T37: Obtain an independent integrated review — [plan](plan-memory-rps.md#t37--obtain-an-independent-integrated-review)
- [x] T38: Safely deliver the extension to GitHub — [plan](plan-memory-rps.md#t38--safely-deliver-to-github)

V2 verification note: `npm ci --no-audit --no-fund` completed (169 packages installed); `npm test` passed (23 files, 108 tests); dedicated `npm run test:a11y` passed (4 files, 6 axe tests; the remaining 19 files/102 tests were skipped by the axe-only name filter); `npm run build`, `npm run verify:routes` (7 routes, trailing-slash variants, 24 assets, unknown-route 404), and `git diff --check` passed. The same full checks passed on the merged GitHub `main` tree. JSDOM emitted its known non-fatal canvas `getContext` warnings during axe. Independent review findings (duplicate C4/TTT IDs, RPS replay affordance, and 320px Memory tile size) were fixed with regression tests, followed by the full gates above. Webdev screenshots were inspected previously at desktop and 375px mobile. GitHub PR [#1](https://github.com/MwaJr3/NeonCore/pull/1) was merged to `main` at `9dc31315e29fa77ca6877f163b166adc14a08293dd1711512b28e4e449a304a5`; the source tree matches the verified target tree. Webdev `origin` remains managed and unchanged; publishing remains disabled.

V2 dependency graph:

```text
T23 → T24 → T25 ─┐
T26 → T27 → T28 → T29 ─┤
T30 ───────────────────┤
T31 ───────────────────┤
T32 ───────────────────┤
                        └─ T33 → T34 → T35 → T36 → T37 → T38
```

## V1 dependency graph (completed)

```text
T1 → T2 → T3 → (T4, T5)
Foundation gate → (T6 → T7 → T8 → T9,
                   T10 → T11 → T12 → T13,
                   T14 → T15 → T16 → T17)
All three playable routes → T18 → T19 → T20 → T21 → T22
```

After the foundation gate, the three game lanes may run independently, but each task passes its own tests/build gate before its dependent task. Lobby integration waits for all three routes. GitHub delivery waits for integrated verification and the independent review.
