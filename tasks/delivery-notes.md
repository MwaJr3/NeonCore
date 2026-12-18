# NEONCORE delivery and review notes

## Delivery

- Target: `https://github.com/MwaJr3/NeonCore` (public repository; default branch `main`).
- The target was inspected before delivery and had no refs or existing commits. The account had permission to push; `main` was not protected.
- The verified project was pushed with a normal, non-forced push to initialize `main`. Since the target was empty, there was no pre-existing branch or work to merge and no pull request was applicable.
- GitHub advertises SHA-256 Git object format, while the source worktree uses SHA-1. An isolated transfer repository was used for the format-compatible push. The converted four-commit history was checked against the source tree: all 102 tracked files matched by content and mode. No global Git configuration was changed.
- A follow-up documentation push briefly produced an incomplete tree because the temporary transfer checkout was missing the project files. This was detected immediately and corrected with a normal fast-forward restoration commit; no force push was used. The final 103-blob GitHub tree was compared with the transfer branch and matched exactly.
- The source worktree's Webdev-managed `origin` remains unchanged. The Webdev site was not published.

## Integrated verification

- Fresh dependency install: `npm ci --no-audit --no-fund`.
- Tests: 5 legacy validation tests and 72 Vitest tests passed. The accessibility suite passed; its jsdom/axe run emitted a nonfatal missing-canvas warning.
- `npm run build` passed.
- `npm run verify:routes` passed: five direct routes, trailing-slash variants, and 20 local runtime assets.
- `git diff --check` passed.
- Browser checks covered gameplay and persistence flows, keyboard/mobile presentation, account validation and login switch, password visibility, delayed demo success, and legal dialog behavior. Vite Preview and a generic static directory server served the nested routes. No host-specific behavior was inferred from those checks.

## Independent review

The first review identified missing runtime copies of the logo and password-eye assets and small mobile controls. The asset copies were added and the relevant control sizing was improved. A read-only follow-up review confirmed the delivered assets match the original source assets and found no blocking account-flow or Hangman-clear regression. No blocking findings remained.

## Remaining limitation

Direct behavior on the Webdev-managed live host has not been verified because publishing was explicitly out of scope. The project is delivered to GitHub only; deployment and host-specific rewrites remain untested.
