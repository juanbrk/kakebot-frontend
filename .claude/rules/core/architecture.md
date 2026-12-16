# Architecture

Frontend of a household-finance platform (Kakebo-style; UI text and comments are in Spanish). React 18 + TypeScript (strict, `noUnusedLocals/Parameters`) + Vite + Tailwind. Early scaffold: pages (`Dashboard`, `Transactions`, `Reports`, `Settings`) are mostly placeholders.

- **Routing**: `src/App.tsx` — `BrowserRouter` with all pages nested under `Layout` (sidebar/shell using `<Outlet>`); `/` redirects to `/dashboard`.
- **Migration status**: the rules below describe the target stack. Until the migration ticket lands, `src/main.tsx`, `src/services/api.ts` and `package.json` still use React Query, axios and `recharts`; do not add new code on those.
- **State**: Redux Toolkit store. UI state (selected month, ARS/USD, filters) lives in slices; server data lives in RTK Query. Derived values use memoized selectors (`createSelector`), each with a unit test.
- **Reads**: Firestore directly, through RTK Query `queryFn` plus `onCacheEntryAdded` with `onSnapshot`. The backend writes `monthly_summaries/{familyId}_{YYYY-MM}` from Firestore triggers and the web only reads them. **Every query filters by `familyId`, taken from the custom claim.** No balance math in the browser.
- **Writes**: only through Firebase Functions (callable). The web never writes to Firestore directly.
- **Auth**: Firebase Auth (email). The account is linked to the Telegram user once, with a code from the bot's `/vincular` command.
- **Backend**: a separate repo (`kakebot-backend`, polyrepo). Env vars are listed in `.env.example`.
- **Shared code**: `@juanbrk/kakebot-shared` (GitHub Packages, published by backend CI) provides shared types plus `parseArgentineAmount`, `formatARS` and `formatUSD`. Never reimplement them here. The `.npmrc` token comes from the environment and is never committed. The no-barrel rule covers this repo's own code, not the package's entry point.
- **Types**: domain models (`User`, `Transaction`, `Category`, …) live in `src/types/index.ts`. Currencies are `ARS | USD`; users belong to a `familyId` and can have a `telegramId` (a Telegram bot is part of the wider system).
- **Path aliases**: `@/*` → `src/*` only (the old `@shared/*` alias is removed in the migration ticket). Aliases are declared in both `vite.config.ts` and `tsconfig.json` — keep them in sync.
- **Forms/validation**: `react-hook-form` + `zod` via `@hookform/resolvers`; charts use ECharts behind one wrapper component; component docs live in Storybook; dates use `date-fns`.

## No barrel imports

Never create or import from barrel files (`index.ts` re-exports, `export * from`, `export * as X from`). Import from the concrete file, e.g. `@/types/transactions.types`, never from a folder. Enforced in `.eslintrc.cjs`: `no-restricted-syntax` bans `export * from`, `export … from`, and imports of bare `.`/`..` or an explicit `index`; `no-restricted-imports` bans the folder aliases `@/types|hooks|components|services|pages|helpers` (extend that list when a new top-level `src/` folder is added). Not caught by lint: a relative folder import like `../types` (indistinguishable from a file) — review for it. (`src/types/index.ts` today is a single definitions file, not a re-export barrel; splitting it by domain is a separate tech-debt ticket.)
