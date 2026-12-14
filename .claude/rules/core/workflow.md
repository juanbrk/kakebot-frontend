# Workflow

## Testing and bug fixes

- Validation is manual, in the browser; use DevTools for state, console and network.
- **Phased bug fixes:** after each phase that claims to fix the bug, pause for the User's browser confirmation before the next phase. Lint and type-check passing is not fix verification.
- Never combine a bug fix with a refactor in the same commit.
- API state goes through React Query (invalidation, optimistic updates), via the shared axios instance in `src/services/api.ts`.

## Task flow

1. Ticket (`/feature`, `/bug`, `/improvement`, `/techdebt`, `/automate`).
2. `/worktree` creates an isolated worktree and branch; implement there, never on `main`.
3. Small steps, each approved and verified (lint + type-check + manual browser check).
4. `/technician-check` (self-review), then `/audit-pr` (fresh-eyes review), then `/pr-note`.
5. `/commit` or `/commit-lite` prepares the message; the User commits.

## Session memory

- Keep `TICKET.md` current whenever a plan or status changes; it is the source of truth across sessions (local only, never committed).
