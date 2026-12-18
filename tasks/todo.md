# NEONCORE Game Hub — Task Tracker

The five-module map and revised specifications, the expanded plan, and this tracker were approved before implementation. The Native execution method was selected. Update task checkboxes only after their specified gate passes.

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

## Dependency graph

```text
T1 → T2 → T3 → (T4, T5)
Foundation gate → (T6 → T7 → T8 → T9,
                   T10 → T11 → T12 → T13,
                   T14 → T15 → T16 → T17)
All three playable routes → T18 → T19 → T20 → T21 → T22
```

After the foundation gate, the three game lanes may run independently, but each task passes its own tests/build gate before its dependent task. Lobby integration waits for all three routes. GitHub delivery waits for integrated verification and the independent review.
