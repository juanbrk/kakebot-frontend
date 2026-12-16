# Workflow

## Testing and bug fixes

- Validation is layered: automated tests (Vitest, Playwright) plus a manual browser check by the User; use DevTools for state, console and network.
- **Phased bug fixes:** after each phase that claims to fix the bug, pause for the User's browser confirmation before the next phase. Lint, type-check and green tests are not verification of the behavior the User sees. For logic bugs, write the failing test first.
- Never combine a bug fix with a refactor in the same commit.
- Server state goes through RTK Query: reads come from Firestore, writes call Firebase Functions (see `architecture.md`). Never compute balances in the browser.

## Task flow

1. Ticket (`/feature`, `/bug`, `/improvement`, `/techdebt`, `/automate`).
2. `/worktree` creates an isolated worktree and branch; implement there, never on `main`.
3. Small steps, each approved and verified (lint + type-check + tests + manual browser check).
4. `/technician-check` (self-review), then `/audit-pr` (fresh-eyes review), then `/pr-note`.
5. `/commit` or `/commit-lite` prepares the message; the User commits.

## Session memory

- Keep `TICKET.md` current whenever a plan or status changes; it is the source of truth across sessions (local only, never committed).
