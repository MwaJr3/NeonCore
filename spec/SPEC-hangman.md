# Spec: NEONCORE Hangman — V1 (`hangman`)

**Status:** Revised proposal incorporating the user's Hangman review. The route, categories, local game, and refresh persistence are approved. This final specification and expanded implementation plan await review before implementation.

## Objective

Add a responsive, keyboard-first Hangman game at `/games/hangman`, reachable from the NEONCORE lobby. Players read rules from the main menu, choose a category, guess a locally selected word, and can pause, resume, start a new category, or quit. Restore the saved match after refresh.

## Assumptions and behavior contract

- Hangman is a single-player local game. No remote word service, multiplayer, user account, leaderboard, or backend is added.
- Categories follow the supplied reference: **Movies**, **TV Shows**, **Countries**, **Capital Cities**, **Animals**, and **Sports**. Ship at least 12 unique valid words per category. Words use uppercase A–Z with optional single spaces or hyphens. Select uniformly from the chosen category using an injectable random source.
- A dictionary validator rejects categories with fewer than 12 entries, duplicate entries, empty entries, or invalid characters. Normalize words before duplicate validation. The random selection function rejects non-finite values and values outside `[0, 1)` with `RangeError`; map valid values with `Math.floor(random * wordCount)`.
- A correct guess reveals every matching letter. Spaces and hyphens are visible automatically. Each distinct incorrect letter reduces health by one. Repeated guesses, invalid keys, and input after a win/loss do not change the match. Eight incorrect guesses lose; revealing all letters wins.
- **Pause actions:** Continue resumes the exact same match. New Category discards the match and opens category selection. Quit Game discards the match and returns to the main menu.
- **Win/loss actions:** Play Again starts a fresh random word in the same category. New Category opens the picker. Quit Game returns to the menu. These actions are binding; Pause-menu Continue is reserved for resuming the same match.
- Persist the match at `neoncore.hangman.v1`, schema version 1. Record shape: `{ version: 1, category: HangmanCategoryId, word: string, guessedLetters: string[], paused: boolean }`, where category IDs are `movies`, `tv-shows`, `countries`, `capital-cities`, `animals`, or `sports`. The saved word must belong to its selected category. Each guess must be unique uppercase A–Z. Derive wrong-guess count, revealed positions, and outcome from the word and guesses; do not persist duplicate counters, result, or phase.
- Reject a saved record with more than eight distinct incorrect guesses, one that satisfies both the win and loss conditions, or a paused match whose derived outcome is terminal. Validate the schema/version, exact category and word membership, the uppercase/unique guess set, and boolean `paused` before restoring. Valid playing, paused, won, and lost records may restore; a terminal record must not be paused. Invalid records recover to the main menu and show a nonblocking persistence notice.
- Persist valid match transitions. If a later `localStorage.setItem()` fails, keep gameplay usable and show a persistent warning that refresh persistence is unavailable. Do not undo a legal action or duplicate a result.
- Selecting New Category or Quit Game attempts to remove the previous match from storage. Expose `clearGameState(storage) -> boolean` and test `removeItem()` failure. Removal failure must not prevent navigation or gameplay. Show a nonblocking warning that a previously saved match might reappear after refresh. Play Again overwrites the terminal record with the new match. Never re-save a discarded match during a route/state transition.
- The reference shows dark blue-violet game surfaces, bright blue rounded controls, category selection, word tiles, a compact category/health display, and a bold win/loss state. Retain the NEONCORE shell; exclude browser/challenge-page overlays.

## Tech Stack

- React components and Sass from `foundation`.
- Pure JavaScript dictionary validation, random selection, game rules, and storage adapters; no game or keyboard framework.
- Versioned `localStorage` with validation and a playable fallback.

## Commands

```sh
npm test
npm run test:a11y
npm run build
```

## Project Structure

```text
games/hangman/index.html                 # Direct static route entry
src/games/hangman/main.jsx                # Page bootstrap
src/games/hangman/GamePage.jsx             # Menu, category, and game flow
src/games/hangman/HangmanBoard.jsx         # Word tiles, health drawing, and status
src/games/hangman/LetterKeyboard.jsx       # On-screen A–Z buttons
src/games/hangman/words.js                 # Six local category dictionaries
src/games/hangman/words.test.js            # Dictionary and random-source validation
src/games/hangman/game.js                  # Pure guessing, outcome, and word selection
src/games/hangman/storage.js               # Versioned load/save/clear validation
src/games/hangman/hangman.scss             # Responsive reference-matched styling
src/games/hangman/game.test.js             # Rules, guesses, and outcomes
src/games/hangman/storage.test.js          # Persistence, invalid state, and failures
src/games/hangman/GamePage.test.jsx        # Flows, keyboard, Strict Mode, axe
src/games/hangman/GameEntry.test.jsx       # Direct-entry/bootstrap contract
```

## Code Style

Keep dictionary validation, selection, guesses, and outcome evaluation pure. Derive wrong guesses and terminal outcome rather than syncing duplicate values. Keep storage effects outside pure transitions and execute them only after an explicit state action; do not use a mount effect to save or replay a game. A discarded match must not be written again after a clear action.

```js
const next = guessLetter(current, letter); // pure; unchanged for duplicate/invalid/terminal input
const outcome = getOutcome(next);          // 'playing' | 'won' | 'lost'
```

Use native buttons for categories and A–Z guesses. Keep health, revealed letters, and persistence/clear warnings available to screen readers, not just visually represented.

## Testing Strategy

- Validate all six dictionaries: at least 12 unique valid words each; reject duplicate, empty, and invalid-character entries. Test valid dictionary selection at `0`, just below `1`, and deterministic bucket boundaries. Reject `NaN`, infinities, negative values, `1`, and values above `1` from the injected random source.
- Unit-test correct/multiple-letter reveal, spaces/hyphens, wrong guesses, duplicate guesses, invalid input, win, exactly-eight loss, and ignored terminal input.
- Test restore validation against malformed JSON/schema, unknown category, a word not in that category, lowercase/non-A–Z/duplicate guesses, more than eight incorrect guesses, simultaneous derived win/loss, paused terminal record, and storage read errors. Derive every outcome from the restored word/guess set.
- Test state transitions: menu → instructions/menu; menu → category → active; active → paused → same match; New Category/Quit clear the old record and navigate; terminal Play Again creates and persists a fresh same-category word.
- Test `localStorage` round trips for active, paused, won, and lost matches. Test `setItem()` failure after successful hydration and `removeItem()` failure on both New Category and Quit. Verify failures do not stop play/navigation, the warning identifies that a saved match could reappear after failed clearing, and a discarded record is not automatically written back.
- Test each physical-key and on-screen guess at most once; keyboard-repeat, shortcut/modifier input, paused, and terminal cases do not consume guesses.
- Render under React Strict Mode. Verify hydration, guesses, outcomes, persistence, and clear transitions are not duplicated. A failed write never rolls back a legal guess.
- Axe-check menu, category, active, paused, win, loss, and persistence-warning states. Manually Tab through the game and finish with keyboard only. Verify logical focus across screens, visible 2px focus, no trap, and concise status announcements.
- Check 320px/375px and 200% zoom, focus/hover, readable contrast, target sizes, and no horizontal overflow. Health status must be text as well as illustration/color.
- Verify direct navigation and refresh at `/games/hangman` serve the correct entry and referenced assets.

## Boundaries

- **Always do:** Keep words local; validate dictionary and persisted state; maintain eight-error rules; support physical and on-screen keyboard input; preserve active progress across refresh; attempt to clear saved state on New Category/Quit; show honest warnings on storage failures; keep play and navigation usable when storage fails.
- **Ask first:** Adding categories, difficulty/time modes, multiplayer, sound/music, scoreboards, accounts, external word lists, or a different visual direction.
- **Never do:** Send words/guesses to a server; store credentials; accept guesses while paused/terminal; count duplicate guesses; block controls on persistence failures; silently re-save a match after the player discards it; represent health only through color or illustration.

## Success Criteria

1. A player can read the rules, choose any category, play, pause/resume, choose a new category, and quit by keyboard or pointer.
2. Each category ships at least 12 unique valid local words. Selection is uniform and rejects invalid injected random values.
3. Correct guesses reveal every match; only distinct incorrect guesses consume health; the player wins by revealing all letters and loses on the eighth wrong guess.
4. Active, paused, and terminal matches restore safely. Impossible or malformed records are rejected. Failed writes never block play; failed removal never blocks navigation and warns that the old save might return.
5. Post-result actions match the approved mapping: Play Again starts a fresh word in the same category; New Category opens the picker; Quit Game returns to the menu. Pause-menu Continue resumes the exact same word.
6. The interface works at 320 CSS pixels and 200% zoom, with visible focus, accessible names/status, adequate contrast, and no horizontal overflow.
7. The six core UI states pass axe checks, and physical/on-screen letter input behaves consistently.
8. Direct navigation and refresh at `/games/hangman` load Hangman and its assets.
9. The game follows the supplied blue-violet reference within the NEONCORE site shell.

## Out of Scope (Deferred)

- Online multiplayer, accounts, remote dictionaries, leaderboards, achievements, telemetry, and server storage.
- Timed play, difficulty settings, hints, undo, custom packs, or non-English localization.
- Audio, speech input, or generated character illustrations.

## Open Questions

- None. The user approved the post-result mapping, dictionary minimum, validation cases, and clear-on-discard behavior described above.
