# Spec: NEONCORE Web Foundation — V1 (`foundation`)

**Status:** Updated proposal following approval of the expanded capability map. Review this revision with the Hangman spec and expanded plan before code changes.

## Objective

Prepare the existing static NEONCORE project for a component-based game hub while preserving the current client-only sign-up/login console at `/access`. Keep the supplied logo, existing account behavior, validation, keyboard and screen-reader support, simulated submissions, privacy copy, and legal dialog. Provide direct static routes at `/`, `/games/connect-four`, `/games/tic-tac-toe`, `/games/hangman`, and `/access` so each page loads and refreshes correctly.

## Assumptions

1. Target modern mobile and desktop browsers down to 320 CSS pixels. SSR and legacy-browser polyfills are out of scope.
2. Use React, React DOM, Vite, and Sass. Set `packageManager` to `npm@10.9.9`, `.nvmrc` to `22`, and `engines.node` to `">=22 <23"`. Preserve exact dependency resolutions in `package-lock.json`.
3. Use a small Vite multipage build with physical entries and ordinary anchors unless the attached Webdev host requires a specific route mapping. Do not add a client-side router without evidence of need.
4. Keep the account HTML, `app.js`, `validation.js`, and existing access styles intact where possible. Move/copy the account page to its `/access` entry and make only path/import changes needed to preserve behavior.
5. Authentication remains simulated. Never transmit or persist callsign, email, or password in the game app.
6. Game progress and scores may be saved locally under the keys specified by their module specs. Storage errors never block play; a failure after successful hydration displays a nonblocking persistence warning.

## Tech Stack

- React and React DOM for the lobby and three game modules.
- Vite for development and a static multipage production build.
- Sass (`.scss`) for shared and feature-local styles.
- Native JavaScript modules for the existing validation/account flow.
- Node's built-in test runner for `tests/validation.test.js`; Vitest, jsdom, React Testing Library, `@testing-library/user-event`, and axe-core for game/component tests.

## Commands

```sh
npm ci
npm run dev
npm test
npm run test:a11y
npm run build
npm run preview
```

The exact `npm test` script is `node --test tests/validation.test.js && vitest run`. This avoids Node's broad test discovery overlapping with Vitest-owned source tests. Configure Vitest to include `src/**/*.test.{js,jsx}`. The exact accessibility command is `vitest run --testNamePattern='axe:'`. Keep these scripts in `package.json` and check the lockfile into the project.

## Project Structure

```text
index.html                              # Lobby entry at /
access/index.html                       # Preserved access markup at /access
games/connect-four/index.html            # Connect Four static entry
games/tic-tac-toe/index.html             # Tic Tac Toe static entry
games/hangman/index.html                 # Hangman static entry
src/app/                                 # Shared React bootstrap/chrome
src/components/                          # Shared header and accessible controls
src/styles/                              # Sass tokens and accessible base styles
src/lobby/                               # Lobby interface (lobby spec)
src/games/connect-four/                  # Connect Four UI/rules/storage (game spec)
src/games/tic-tac-toe/                   # Tic Tac Toe UI/rules/storage (game spec)
src/games/hangman/                       # Hangman UI/rules/words/storage (game spec)
assets/                                  # Existing fonts, logo, and NEONCORE assets
scripts/                                 # Build/route-check helpers only if needed
spec/                                    # Capability map and module specifications
```

Adjust exact entry filenames to Vite conventions while preserving the approved public route paths and nested asset URLs.

## Code Style

Keep rules and match transitions pure. Derive turn and result from board/guess state rather than synchronizing duplicate counters. Keep components, styles, and storage adapters feature-local. Use native anchors, buttons, fieldsets, and labels. Keep shared Sass tokens in one place and avoid unnecessary global state, dependencies, or animation code.

```js
export function applyMove(board, column, player) {
  // Return a new board for a legal move, or the original board if illegal.
  // Keep DOM, browser storage, and React state outside this function.
}
```

## Testing Strategy

- Retain and run the existing validation tests without changing their expected behavior.
- Assert that the production build emits all five approved routes and that nested CSS/JS/assets resolve from direct route URLs.
- Regress the access form contract: field IDs/names, required behavior, validation, password visibility, account-mode switching, legal dialog, keyboard/screen-reader feedback, local simulated submission, and privacy language.
- Test static route entry and refresh for `/`, each game route, and `/access`; verify direct paths do not fall back to the lobby or return a 404.
- Axe-check the lobby, all three games, and access flow. Hangman coverage includes menu, category, active, paused, terminal, and persistence-warning states. Supplement automation with keyboard-only, reduced-motion, zoom, focus, and touch-size checks.
- Keep tests local and deterministic. No network, analytics, authentication service, or backend fixtures.
- Confirm a later `localStorage.setItem()` failure does not crash or roll back gameplay; test both the storage adapter and each applicable UI.

## Boundaries

- **Always do:** Preserve the existing access experience and identity assets; retain the validation suite; use Node/npm versions and exact lockfile above; validate and smoke-test all five routes; scope styles/state by module; never transmit or save account credentials.
- **Ask first:** Changing account field IDs/names/order, validation rules, consent/privacy copy, access behavior, or logo/brand identity; adding a backend; deploying/publishing the Webdev project; or adding a large router/animation framework. The user separately requested Git commits and delivery to `https://github.com/MwaJr3/NeonCore`; verify repository access and branch protections in the implementation plan.
- **Never do:** Remove the existing account experience, break keyboard/screen-reader features, store credentials, introduce online matchmaking, or deploy the Webdev project without explicit authorization.

## Success Criteria

1. With Node 22 and npm 10.9.9, `npm ci`, `npm test`, `npm run test:a11y`, and `npm run build` complete successfully.
2. The production output directly serves and refreshes `/`, all three game routes, and `/access`, with route-specific titles and assets resolving.
3. The existing sign-up/login experience and reusable validation remain at `/access`, preserving its forms, field names, required behavior, accessible feedback, and local-only submission promise.
4. The existing logo and fonts load on `/access` and all new routes.
5. Accessibility checks cover the lobby, three games, and access flow. Manual keyboard checks verify the access mode switch and complete keyboard-only Hangman play.
6. No account credentials are stored or sent. Webdev publishing is not performed.

## Out of Scope (Deferred)

- Real authentication, profiles, online accounts, remote leaderboards, and matchmaking.
- SSR, service-worker/PWA behavior, telemetry, and analytics.
- A global client-side router unless deployment evidence requires one.
- Replacing the existing sign-up/login implementation for stylistic consistency.

## Open Questions

- None about route ownership, dependencies, or the account contract. Verify exact static-host alias handling for `/access` against the attached Webdev project before implementation.
