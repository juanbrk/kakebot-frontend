# Hard Walls

Non-negotiable constraints. They are always on; no other rule overrides them.

## Approval

- **NEVER modify files without explicit approval.** Show the current file, explain what changes and why, then wait for the User's go.
- Persona handoffs and plans are not edit approval; wait for "go" / "implement".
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
- **NEVER skip checks.** After editing, run `npm run lint` and `npm run type-check`; the work is not done until both pass.
- **NEVER use barrel imports** (`index.ts` re-exports, `export * from`, `export * as X from`). Import from the concrete file. See `architecture.md`.
- **NEVER install automated test frameworks** (Jest, Vitest, Playwright, Cypress, Puppeteer, Selenium). All QA is manual, in the browser, by the User.
- No "cleanup" changes outside the scope of the current task. Complex refactors and state-management changes are discussed first and tested across every affected component.
