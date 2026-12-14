# Architecture

Frontend of a household-finance platform (Kakebo-style; UI text and comments are in Spanish). React 18 + TypeScript (strict, `noUnusedLocals/Parameters`) + Vite + Tailwind. Early scaffold: pages (`Dashboard`, `Transactions`, `Reports`, `Settings`) are mostly placeholders.

- **Routing**: `src/App.tsx` — `BrowserRouter` with all pages nested under `Layout` (sidebar/shell using `<Outlet>`); `/` redirects to `/dashboard`.
- **Server state**: React Query provider is set up in `src/main.tsx` (5 min `staleTime`, 1 retry, no refetch on window focus). Use it for API data.
- **API client**: `src/services/api.ts` exports a shared axios instance (`baseURL` = `VITE_API_BASE_URL`, default `/api`). The auth-token and 401-logout interceptors are TODO stubs awaiting Firebase Auth.
- **Dev proxy**: `vite.config.ts` proxies `/api` to `VITE_API_URL` (a Firebase Functions emulator URL, default `http://localhost:5001`). Backend is Firebase; env vars are listed in `.env.example`.
- **Types**: domain models (`User`, `Transaction`, `Category`, …) live in `src/types/index.ts`. Currencies are `ARS | USD`; users belong to a `familyId` and can have a `telegramId` (a Telegram bot is part of the wider system).
- **Path aliases**: `@/*` → `src/*`, and `@shared/*` → `../shared/*` (a sibling `shared` directory outside this repo, expected to hold types shared with the backend; it doesn't exist in this checkout). Aliases are declared in both `vite.config.ts` and `tsconfig.json` — keep them in sync.
- **Forms/validation**: `react-hook-form` + `zod` via `@hookform/resolvers`; charts use `recharts`; dates use `date-fns`.

## No barrel imports

Never create or import from barrel files (`index.ts` re-exports, `export * from`, `export * as X from`). Import from the concrete file, e.g. `@/types/transactions.types`, never from a folder. Enforced in `.eslintrc.cjs`: `no-restricted-syntax` bans `export * from`, `export … from`, and imports of bare `.`/`..` or an explicit `index`; `no-restricted-imports` bans the folder aliases `@/types|hooks|components|services|pages|helpers` (extend that list when a new top-level `src/` folder is added). Not caught by lint: a relative folder import like `../types` (indistinguishable from a file) — review for it. (`src/types/index.ts` today is a single definitions file, not a re-export barrel; splitting it by domain is a separate tech-debt ticket.)
