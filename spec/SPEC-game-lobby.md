# Spec: NEONCORE Game Lobby — V1 (`game-lobby`)

**Status:** The original three-game V1 lobby is delivered. The approved V2 extension adds Memory and Rock, Paper, Scissors/RPSLS launchers and depends on `foundation` plus all five game modules.

## Objective

Make `/` the NEONCORE arcade landing page. Preserve the delivered Connect Four, Tic Tac Toe, and Hangman launchers; the approved V2 extension adds real playable Memory and Rock, Paper, Scissors/RPSLS pages. Visitors can launch all five local games and return to sign-up/login at `/access`. Do not replace the launchers with empty card mockups.

## Assumptions

- Preserve the existing NEONCORE wordmark, Orbitron/JetBrains Mono typography, near-black/electric-lime identity, strong square geometry, and dark-theme accessibility conventions.
- Continue the logo and site shell in the lobby. Use the user-provided reference for the Connect Four board itself: vivid purple play area, white board, strong dark outlines, and pink/yellow pieces. Treat the game board's color contrast and player identification as a separate game palette; retain labels/patterns/status so color is not the only cue.
- The lobby's five launchers are semantic anchor links to `/games/connect-four`, `/games/tic-tac-toe`, `/games/hangman`, `/games/memory`, and `/games/rock-paper-scissors`. An account action links to `/access`; no fake metrics, endorsements, matchmaking promises, or credentials are added.
- Physical static route entries are preferred to a JavaScript-only history router so deep links work on static hosting.

## Tech Stack

- React functional components and local data for five game links.
- Sass and shared tokens from `foundation`.
- Native `<a>` navigation; no additional client-router package.

## Commands

```sh
npm test
npm run test:a11y
npm run build
```

## Project Structure

```text
src/lobby/LobbyPage.jsx       # Page content and real launch links
src/lobby/GameLauncher.jsx    # Reusable accessible launcher
src/lobby/lobby.scss          # Responsive layout and interaction states
src/lobby/LobbyPage.test.jsx  # Route and link contract tests
index.html                    # Root route entry, owned by foundation
```

## Code Style

Keep the game catalog small and local. Render semantic links from a readable game definition rather than duplicating cards or adding a global registry.

```jsx
const games = [
  { href: '/games/connect-four', title: 'Connect Four', summary: 'Take four in a row.' },
  { href: '/games/tic-tac-toe', title: 'Tic Tac Toe', summary: 'A quick tactical duel.' },
  { href: '/games/hangman', title: 'Hangman', summary: 'Solve a word before eight misses.' },
  { href: '/games/memory', title: 'Memory', summary: 'Find every matching pair.' },
  { href: '/games/rock-paper-scissors', title: 'Rock, Paper, Scissors', summary: 'Challenge the computer in RPS or RPSLS.' },
];
```

Avoid repeated generic status labels, filler metrics, oversized hero content that pushes launch actions below the fold on a phone, and card containers without a functional selection role.

## Testing Strategy

- Assert `/` contains a single main landmark, NEONCORE logo with correct alternative text, clear page title, visible launch links for all five games, and the account access link.
- Test link destinations against all five game routes and verify the static production output includes each destination entry.
- Axe-check the lobby at 320px/375px and desktop width. Check keyboard order, focus visibility, touch target sizes, hover without touch-only side effects, and reduced motion.
- Check that the primary launch links remain in the initial mobile viewport without obscuring the site identity or accessibility skip link.

## Boundaries

- **Always do:** Make all five games reachable and playable, keep the supplied logo, use explicit routes and real link semantics, prioritize the mobile launch path, and include hover/focus/active states.
- **Ask first:** Changing which page owns `/`, removing `/access`, adding promotional claims, or publishing.
- **Never do:** Ship links to `#`, dead placeholder pages, fabricated social proof, a server dependency, or an inaccessible card that only responds to pointer clicks.

## Success Criteria

1. `/` presents and links to playable Connect Four, Tic Tac Toe, Hangman, Memory, and Rock, Paper, Scissors pages, plus the existing account route.
2. Navigation works by keyboard, pointer, and touch, with visible focus and interaction states.
3. At 320px wide, all five game links and the header remain usable without horizontal overflow; launch actions are immediately discoverable.
4. Page hierarchy uses NEONCORE logo/type/identity while each game's surface follows its own supplied reference.
5. Direct route and refresh behavior for all five game destinations is covered by the foundation's static build checks.
6. No fabricated user counts, rankings, peer presence, or competitive-network backend capabilities are claimed.

## Out of Scope (Deferred)

- News, streams, community features, public profiles, authentication-gated matches, advertising, and promotional campaign content.
- Game-mode state in the lobby; launchers navigate to the games, which own mode/settings/state.

## Open Questions

- None on page ownership, navigation, or brand assets. The game-reference directions are specified per module; implementation must keep each palette within its game surface and retain the shared NEONCORE shell.

## Design system — approved references and implementation constraints

- **Artifact/audience:** Mobile-first game lobby and local game pages for casual competitive players; an existing NEONCORE access flow remains reachable.
- **Visual language:** NEONCORE's dark terminal shell (near-black navy, electric lime, Orbitron display and JetBrains Mono UI) with focused, game-specific reference treatments: Connect Four (violet field, white play surface, black stroke, pink/red and golden-yellow discs); Tic Tac Toe (dark teal field, lifted teal cells, cyan X, golden-yellow O, compact score controls); Hangman (dark blue-violet game surfaces, vivid blue rounded controls, word tiles and category/outcome screens); Memory (the supplied setup, board, scoreboard, and completion views, excluding capture chrome); Rock, Paper, Scissors (the supplied dark navy/blue panel with circular hand/action controls and accent rings, adapted to NEONCORE).
- **Mode:** Product extension. Keep the existing logo, type, tone, `/access` route, and account behavior. Do not redesign the access screen. Confine each game's distinct reference palette to its own play surface and controls.
- **Design dials:** Variance **4/10** (stable shell with five distinct game palettes); motion **2/10** (disc entry and concise state feedback only); information density **5/10** (lobby and game controls visible without decorative metadata); asset dependence **3/10** (existing logo and supplied screenshots are authoritative; no generated/stock art required); brand fidelity **10/10** outside game surfaces and **8/10** within them.
- **Shape/material:** Sharp square NEONCORE shell panels. Within each game, follow its own reference: circular Connect Four discs on a white grid; softly lifted square Tic Tac Toe cells on teal; Hangman's layered indigo/blue word, category, and outcome panels; Memory's supplied setup, board, scoreboard, and completion hierarchy; and RPS's dark navy/blue panel with circular action controls and distinct accent rings. Avoid generic rounded card grids in the lobby; keep game controls comfortably sized and responsive.
- **Motion:** Short fall/settle on newly played Connect Four disc, capped at a few hundred milliseconds; no motion required for Tic Tac Toe or the AI's turn. Do not delay input/state or cause layout shifts. `prefers-reduced-motion` shows the final board state immediately.
- **Responsive hierarchy:** At mobile widths, compact brand/navigation → direct game choices → rules/help and match controls; center and scale the 7×6 board to available width; place mode/difficulty/restart/status controls in a non-overflowing stack. At desktop, use a stable arena-and-controls grid without splitting the board from its status.
- **Accessibility constraints:** Maintain readable contrast (including dark discs on white board), patterned/labelled player turns, visible 2px focus, real button/link targets, polite turn and assertive terminal announcements, reduced motion, keyboard/touch parity, and layouts that reflow without zoom dependence.
- **Highest design risk:** Combining the existing lime/dark identity with five distinct game-reference palettes without making the games feel like separate products. Resolve by confining each reference palette to its own play surface, retaining the NEONCORE shell, and checking all supplied screenshots and 320px/mobile layouts.
- **Rollback:** If board color or layout integration competes with contrast/usability, retain the NEONCORE dark shell and simplify the board to the high-contrast white grid while keeping its reference colors for discs and board surround.
