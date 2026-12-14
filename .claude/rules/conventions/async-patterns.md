---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/hooks/**/*.ts"
---

# React Query: `isFetching` vs `isLoading`

`isLoading` is `true` only when there is **no cached data** and a fetch is in flight. On any later fetch — including when a drawer or modal reopens with stale cached data — it is `false` even while the refetch runs. `isFetching` is `true` on **every** active fetch.

**Rule:** use `isFetching` (not `isLoading`) for skeleton/loading guards in any component that can remount (drawers, modals, side panels). With `isLoading`, stale data flashes through without a loading indicator on every reopen after the first.

```typescript
// ✅ Correct — shows the skeleton on every reopen
const { data, isFetching, isError } = useSearchTransactions({ enabled: open });
if (isFetching) return <Skeleton />;

// ❌ Wrong — stale data shows on reopen; isLoading is false once the cache is populated
const { data, isLoading } = useSearchTransactions({ enabled: open });
if (isLoading) return <Skeleton />;
```

Use `isLoading` only when you explicitly want stale data shown without re-triggering the skeleton (e.g. background syncs where a layout shift would be disruptive).

Note: `src/main.tsx` sets a 5 min global `staleTime`, so cached data is common; the rule still applies to anything that can remount.

---

# Promises in JSX callbacks

Never leave a promise floating. When the result does not matter, mark it explicitly; when it does, chain `.then(...).catch(...)`.

- Prefer TanStack `mutate()`: it returns `void` and routes a rejection to the mutation's `onError`.
- `mutateAsync()` rejects on failure, so it needs `.catch()` (or a surrounding `try`/`catch`); a bare `void mutateAsync(...)` is an unhandled rejection.
- `void promise;` as a standalone statement is acceptable only if the promise cannot reject unhandled.

```typescript
// ✅ mutate() — the mutation's onError handles failure
onClick={() => {
  deleteTransaction.mutate(id);
}}

// ✅ mutateAsync() — the caller catches
onClick={() => {
  deleteTransaction
    .mutateAsync(id)
    .then(() => { closeDrawer(); })
    .catch(() => { /* surfaced by the api interceptor */ });
}}

// ❌ unhandled rejection
onClick={() => {
  void deleteTransaction.mutateAsync(id);
}}
```

The ESLint rules `no-void` and `@typescript-eslint/no-floating-promises` are **not** configured in this repo yet; follow this by convention until they are.
