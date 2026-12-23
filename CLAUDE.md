# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Household-finance frontend (React 18 + TypeScript + Vite + Tailwind, Firebase backend). Detail lives in `.claude/rules/`; this file is the index.

## Session Rules

Before you answer, list what you'd need to know that I haven't told you.

End EVERY answer with a "## 80/20" section, placed last, with a line (`---`) above it. Bottom line only, nothing new. Show a line only when it has real content:

- ✅ Result: always. One line.
- 👉 Next: only if I must do something. Numbered, action in bold.
- ❓ Decide: only if the choice is mine.
- ⚠️ Watch out: only a real risk.
- 🔀 Git: only if a repo changed.

Bold the key actions, so the bold text alone is the answer.

## Commands

```bash
npm run dev          # Vite dev server on :5173
npm run build        # tsc && vite build (type-check gates the build)
npm run type-check   # tsc --noEmit
npm run lint         # eslint, --max-warnings 0 (any warning fails)
npm run preview      # serve the built dist/
npm run test         # Vitest once (unit/component, jsdom, TZ=UTC); exits on its own
npm run test:watch   # Vitest in watch mode
```

Testing stack (fixed): Vitest + React Testing Library (installed; test files sit next to the file they test, `src/test/` holds only the shared setup and tests of the test environment itself, such as the timezone check), Playwright against the Firebase emulators, Storybook. Playwright and Storybook are installed step by step with approval; `npm run test:e2e` (Playwright) needs the emulators running and is run on demand, not after every edit. The User still confirms behavior in the browser.

## After editing

Always run `npm run lint`, `npm run type-check` and `npm run test`.

## CI (`.github/workflows/ci.yml`)

Runs on every PR to `main` and every push to `main`: `npm ci`, lint, type-check, tests and build. It only verifies, never deploys. Node comes from `.nvmrc`; `npm ci` reads `@juanbrk/kakebot-shared` with the job's `GITHUB_TOKEN`.

- The job name `verificar` is the check that `main`'s branch protection requires. Renaming it means updating the protection too, or PRs wait forever.
- Neither the tests nor the build need `VITE_*` today. The first test that imports `src/services/firebase.ts` will (it throws without a `projectId`): mock the module or give it a dummy value in the workflow, never a real one.

## Rules (`.claude/rules/`)

- **Every session**: `core/hard-walls.md` (always on, overrides everything), `core/workflow.md`, `core/architecture.md` (routing, state, Firestore reads and Functions writes, shared package, aliases, and the **no-barrel-imports** rule).
- **By file path** (`paths:` frontmatter, loads when a matching `src/` file is read or edited): `conventions/structure.md` (component/hook/type file layout), `conventions/naming.md`, `conventions/types.md` (types per domain, no barrels), `conventions/async-patterns.md` (`isFetching` vs `isLoading`, promises in callbacks).

## Hooks (`.claude/hooks/`, wired in `.claude/settings.local.json`)

`settings.local.json` is gitignored; `settings.example.json` is the committed template (copy it on a fresh clone). Hooks are ES modules (`.claude/hooks/package.json`).

- **PreToolUse** `protect-sensitive-files`: blocks Read/Grep/Bash touching `.env*` (except `.env.example`), `.pem`, `.key`, `secrets/`, `credentials/` — even when the string only appears inside a command.
- **PostToolUse** (Write/Edit): `typecheck` (tsc on `src/` edits), `format` (`eslint --fix`), `warn-any-in-types` (`any` in `*.types.ts`), `warn-is-loading` (`isLoading` vs `isFetching` in components/pages).
- **SessionStart** (`startup`) `roadmap-sync.cjs`: for each `Pendiente` row of the main checkout's `docs/roadmap.md` (found via `--git-common-dir`, so it works from a worktree) whose Trello card is in HECHO, flips Estado to `Hecho` and prints "<ID> pasó a Hecho: pedí revisión de impacto". Skips rows without a link, `[Familia]` or "checklist". Silent when nothing changes; one warning line, roadmap untouched, on missing credentials, network or API errors, or when the roadmap has no ID/Trello/Estado table. The hook command reads `TRELLO_KEY` and `TRELLO_TOKEN` from the macOS Keychain (items `kakebot-trello-key` and `kakebot-trello-token`, read-only token) and passes them to the hook process only; never committed, never in a file. `ROADMAP_PATH` points it at a copy for manual tests; set but empty, it warns and stops instead of touching the real roadmap. Logic tested in `roadmap-sync.test.js`.

## Ticket Tracking (TICKET.md)

Each worktree tracks its ticket in a local, gitignored `TICKET.md` at the worktree root (`git rev-parse --show-toplevel`), in Spanish. Full convention: `~/.claude/shared/ticket-md.md`.

- **6 sections, never a 7th**: `Contexto`, `Pendientes`, `Criterios de aceptación`, `Hecho`, `Diferido`, `Checkpoints`. Schema marker `<!-- ticket-schema: v1 lang=es -->` on line 1. Soft limit 150 lines (`/ticket-consolidate`).
- **Hooks** (`.claude/hooks/`, `.cjs` because `package.json` is ESM; wired in `settings.local.json` with `$CLAUDE_PROJECT_DIR`):
  - `ticket-check.cjs` (PostToolUse `Edit|Write|MultiEdit`): editing a source file (`.ts .tsx .js .jsx .css .html .json`, outside `.claude/`, `docs/`, lockfiles) unchecks `pr-audit`; editing `TICKET.md` past 150 lines suggests `/ticket-consolidate`.
  - `ticket-backfill.cjs` (UserPromptSubmit, every message): once a real commit lands, replaces `` `PENDING-SHA` `` in `Hecho` with the real SHA and drops the `<!-- pending-since: … -->` marker. `/commit` and `/commit-lite` only write `PENDING-SHA` plus that marker; never a real SHA.
- **Checkpoints**: `/technician-check` is the only skill that ticks `technician-check`; `/audit-pr` ticks `pr-audit`.

## Memory logs (`.claude/memory/`)

- `memory-sessions.md` (what was done) and `memory-decisions.md` (what was decided, and why): versioned, newest first, updated by `/commit`.
- Entries in both logs: newest on top (right under the `#` heading), ≤ 3 bullets, never paragraphs, outcomes only, no file or function names. Overrides the `/commit` and `/commit-lite` defaults (5 bullets, "append", 1-paragraph decisions).
- No hook, no `dream-state.json`: consolidate by hand with `/mem-consolidate`.

## Branching

Only `main` exists, plus one branch per worktree. Never implement on `main`; work in a worktree.
