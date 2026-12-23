# Hard Walls

Non-negotiable constraints. They are always on; no other rule overrides them.

## Approval

- **NEVER modify files without explicit approval.** Show the current file, explain what changes and why, then wait for the User's go.
- Persona handoffs and plans are not edit approval; wait for "go" / "implement". A "go" covers only the next phase: show its exact changes first, then stop when it is done. Auto mode is not approval.
- Memory updates (session and decision logs, auto-memory) don't need approval.
- Work incrementally: each step isolated, testable and working before the next. Finish the current step cleanly; no half-finished features.
- Prefer a formal ticket (`/feature`, `/bug`, `/improvement`) before implementing a feature or bug.
- After a new planning phase, re-read any file changed since implementation ended (linter fixes, user edits) before finalizing the plan.

## Git

- **NEVER begin implementation on `main`.** Only `main` and per-worktree branches exist. Before editing, run `git rev-parse --abbrev-ref HEAD`; if it is `main`, stop and ask for the feature worktree path.
- **NEVER create commits.** The User does all git operations; hand back a summary (and a message if asked).
- **NEVER force push** to `main` or any shared branch.
- **NEVER commit** environment files (`.env*` other than `.env.example`) or hardcoded secrets (tokens, API keys, Firebase credentials, user IDs). Read config only through `import.meta.env.VITE_*`.

## Code Standards

- **NEVER install packages without approval.**
- **NEVER skip checks.** After editing, run `npm run lint`, `npm run type-check` and `npm run test`; the work is not done until all pass.
- **NEVER use barrel imports** (`index.ts` re-exports, `export * from`, `export * as X from`). Import from the concrete file. See `architecture.md`.
- **The testing stack is fixed**: Vitest + React Testing Library (unit/component), Playwright against the Firebase emulators (e2e) and Storybook (components). **NEVER add another runner** (Jest, Cypress, Puppeteer, Selenium). Vitest + RTL are installed; Playwright and Storybook are installed only with approval, one step at a time.
- **Pure logic ships with tests**: any helper, selector or transformer that produces a number or date the user sees (month boundaries, percentages, parsing, formatting) gets a unit test in the same change.
- No "cleanup" changes outside the scope of the current task. Complex refactors and state-management changes are discussed first and tested across every affected component.
