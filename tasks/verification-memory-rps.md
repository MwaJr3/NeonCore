# NEONCORE V2 extension verification procedure

**Status:** Approved; execute after implementation is complete. This procedure does not authorize publishing the Webdev site.

## 1. Clean baseline and repository hygiene

From the project root, record `git status --short --branch` and `git remote get-url origin`. Confirm only intended source/spec/test/documentation files are changed; do not stage uploaded screenshot references, credentials, `node_modules`, or `dist/`. Keep Webdev `origin` unchanged and confirm `publishing.auto_publish` remains `false`.

Run the exact commands:

```sh
npm ci --no-audit --no-fund
npm test
npm run test:a11y
npm run build
git diff --check
```

The existing test command runs `node --test tests/validation.test.js && vitest run`. Record actual test totals, build outcome, and any non-fatal tooling warning. No dependency or lockfile change is expected.

## 2. Game rule and persistence tests

Run focused Vitest files for each engine before the full suite. Memory must verify 8/18 pairs; deterministic Fisher–Yates order; multiplicity; non-mutation; invalid RNG values; all legal/illegal selection transitions; mismatch lockout; 700ms resolution; match scoring and same-player continuation; multiplayer turn advance; Solo attempts/time behavior; completion, ties, replay and setup return. No Memory storage tests should exist.

RPS must cover all nine standard and all 25 RPSLS pairings, including all draws and symmetry; valid/invalid RNG boundaries; unique injected IDs; duplicate/stale result no-op, including replaying an older ID after a later round has started; exact one-counter updates; variant policy; and score reset. Verify refresh restores only the completed score/result, leaves no active ID, rejects a pre-refresh completion, and assigns a fresh ID on the next explicit choice. Test version 1 serialization at `neoncore.rps.v1`, schema validation, corrupt-data recovery, one-write result+score atomicity, `getItem`/`setItem` failures, and `removeItem` failure only if the adapter actually uses removal; verify warning lifecycle.

Connect Four and Tic Tac Toe tests must validate unique match IDs and idempotent terminal transitions, plus exact version-1-to-version-2 migration at `neoncore.connect-four.v2` and `neoncore.tic-tac-toe.v2`. Confirm valid old scores/terminal results survive without a second score increment, invalid legacy records are rejected safely, and failed migration writes retain the valid V1 snapshot while showing a nonblocking warning. Run Hangman tests for its unchanged versioned contract, clear-on-discard, and successful clear/save recovery of persistence warnings.

## 3. Accessibility, component, and manual game flows

Run `npm run test:a11y`. Verify setup controls and tile/choice buttons have accessible names, logical keyboard order, visible focus, hover styling, status announcement, and no color-only state. Where an assistive-technology runtime is available, manually confirm announcements and focus flow with a screen reader. Exercise reduced-motion preference. Use controlled timers for Memory mismatch reveal, ensure no third selection is accepted, and verify Solo elapsed time starts on first selection and stops at completion.

Manually complete at least one Memory Solo game and one hot-seat game, including mismatch, successful match extra turn, 6×6 and icon configuration, multiplayer draw/winner result, replay, and Back to Setup. Complete RPS standard and RPSLS games, including draw, wins/losses, Play Again, variant switch, reset, refresh persistence, corrupt record, and storage warnings. Exercise existing Connect Four, Tic Tac Toe and Hangman end-to-end flows, plus `/access` sign-up/login validation, password visibility, legal dialog, and simulated success.

## 4. Responsive checks

Inspect 320px, 375px and an intermediate mobile width, tablet, and desktop. Test 200% zoom, no horizontal overflow, game board fit, 44×44px targets where feasible, status text contrast, persistent focus, scroll/focus behavior, and fixed-width overflow. Repeat a representative memory and RPS flow with `prefers-reduced-motion: reduce` enabled.

## 5. Production-style route verification without SPA fallback

`npm run verify:routes` must build/inspect `dist/` via a static directory server that serves actual files and directory `index.html` only; it must not return the lobby app for unknown paths. Verify the following route entries are present and deliver route-specific titles/shells/assets:

| Route | Static entry |
|---|---|
| `/` | `dist/index.html` |
| `/games/connect-four` | `dist/games/connect-four/index.html` |
| `/games/tic-tac-toe` | `dist/games/tic-tac-toe/index.html` |
| `/games/hangman` | `dist/games/hangman/index.html` |
| `/games/memory` | `dist/games/memory/index.html` |
| `/games/rock-paper-scissors` | `dist/games/rock-paper-scissors/index.html` |
| `/access` | `dist/access/index.html` |

For each, test direct request in a fresh browser tab, refresh at the route, request with and without trailing slash, ordinary navigation from the lobby/header, and every local CSS/JS/image reference. Include an unknown URL canary that returns 404 rather than the lobby page. Ensure route asset paths work from nested paths.

If GitHub Pages is the intended host under a repository subpath such as `/NeonCore/`, build with the corresponding base-path configuration and repeat the route/refresh/asset checks under that prefix. Do not infer subpath correctness from a root-mounted local test. If the target host is not GitHub Pages, test its documented base-path behavior instead.

Do not treat Vite's dev-server fallback or Vite Preview route aliases alone as proof of production static routing. Vite Preview remains useful for visual inspection, not this strict hosting check.

## 6. Intended host and publication boundary

The previously recorded instruction is not to publish the Webdev site; retain `auto_publish: false`. Therefore, direct behavior on the actual Webdev public host cannot be claimed or verified in this task. The strict static-server check above is required and should catch missing physical entries, but host-specific rewrites remain an explicit pending check. If the user later authorizes publication, request that authorization separately, publish only after successful local verification, then repeat direct route/refresh/link checks on the live host. Never publish automatically as part of this plan.

## 7. Independent review and GitHub delivery

After all local gates pass, request a fresh independent blocker-focused review of the complete diff, all five game contracts (including the Hangman warning-only update), score ID/migration behavior, browser-storage failures, route/refresh behavior, accessibility, responsive layouts, `/access`, and scope. Fix only evidenced findings and rerun relevant tests plus the full command set.

Before GitHub delivery, inspect current target permissions, default branch, tree, history, and branch protections. Preserve the Webdev-managed `origin`; use a separate SHA-256-compatible transfer workflow if the prior object-format mismatch still applies. Do not force-push. Use a short-lived feature branch and safe PR/merge procedure. After merge, verify the target default branch commit and exact tree, confirm source/remote working state, and rerun `npm ci`, the full tests, accessibility suite, production build, and strict static-route verification against the merged tree. Do not publish the Webdev site.

## Execution record — 2026-12-22

- `npm ci --no-audit --no-fund`: passed; 169 packages installed. No dependency or lockfile changes were introduced.
- `npm test`: passed; 23 test files, 108 tests.
- `npm run test:a11y`: passed; 4 files and 6 axe tests passed; 19 files/102 tests were skipped by the axe-only test-name filter. axe/JSDOM emitted known non-fatal `HTMLCanvasElement.prototype.getContext` warnings.
- `npm run build`: passed.
- `npm run verify:routes`: passed; all seven physical static routes, trailing-slash variants, 24 local assets, and the unknown-route 404 canary were checked.
- `git diff --check`: passed.
- The independent review identified three issues, all fixed and regression-tested: repeated Connect Four/Tic Tac Toe injected IDs are disambiguated, RPS “Play another round” transitions to a visible ready state without erasing the persisted completed result, and mobile Memory spacing now fits six 44px columns at 320px where feasible. All local commands above were rerun after these fixes.
- Prior visual inspection covered desktop 1280×900 and mobile 375×812; Webdev publish remains disabled. Live-host routing was not tested because publication is not authorized.
- GitHub target inspection found `MwaJr3/NeonCore` is public, `main` is the default branch, current account has admin/write permission, and branch protection is absent. The changes were transferred to a separate SHA-256 clone so the managed Webdev `origin` was not changed. PR [#1](https://github.com/MwaJr3/NeonCore/pull/1) was merged normally on 2026-12-22. Merged `main` is commit `9dc31315e29fa77ca6877f163b166adc14a08293dd1711512b28e4e449a304a5` with tree `160f0465602d8448e786c12fea5a97ca3a0d2cbab7d7aa9996e1a744e1fc1e91`; the separate clone is clean and source parity check reported no differences (excluding Git metadata, dependencies, build output, and temporary references).
- After fetching and checking out merged `main`, `npm ci --no-audit --no-fund`, `npm test` (23 files/108 tests), `npm run test:a11y` (6 passed axe tests; 102 skipped by filter), `npm run build`, `npm run verify:routes` (7 routes, trailing-slash variants, 24 assets, unknown-route 404), and `git diff --check` all passed against the merged tree. Webdev publishing remains disabled and the live host was not accessed.
