---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/hooks/**/*.ts"
---

# RTK Query: `isFetching` vs `isLoading`

`isLoading` is `true` only on the hook's **first** load, when it has no data at all; after that it stays `false`. `isFetching` is `true` on **every** request in flight, including when the query argument changes (switching the selected month, the currency, a filter).

On an argument change the hook keeps returning the **previous** argument's `data` while the new one loads (`currentData` is `undefined` until it arrives). Guarded by `isLoading`, the screen shows last month's totals under this month's label.

**Rule:** use `isFetching` (or `currentData`) for skeleton/loading guards on any query whose arguments can change.

```typescript
// ✅ Correct — skeleton while the newly selected month loads
const { data, isFetching, isError } = useMonthlySummary({ familyId, month });
if (isFetching) return <Skeleton />;

// ❌ Wrong — after the first load, isLoading stays false: the previous month's data shows for the new month
const { data, isLoading } = useMonthlySummary({ familyId, month });
if (isLoading) return <Skeleton />;
```

**Remounts are not refetches.** A drawer or modal that reopens while its cache entry is still alive (`keepUnusedDataFor`) gets the cached data instantly, with no fetch, and `onSnapshot` has kept it current; showing it is correct. Do not add `refetchOnMountOrArgChange` to force a skeleton: it costs Firestore reads for data that is not any fresher. Changes pushed by `onSnapshot` update the cache without a fetch, so they never toggle `isFetching`.

Use `isLoading` only for first-load-only placeholders, where a skeleton on later fetches would cause a disruptive layout shift.

---

# Promises in JSX callbacks

Never leave a promise floating. When the result does not matter, mark it explicitly; when it does, chain `.then(...).catch(...)`.

- An RTK Query mutation trigger returns a promise that resolves with `{ data }` or `{ error }`; it does not reject. Call `.unwrap()` to get a promise that rejects on failure, and always chain `.catch()` (or use `try`/`catch`).
- A bare `void trigger(id)` silently drops the error, and `trigger(id).unwrap()` without `.catch()` is an unhandled rejection.
- `void promise;` as a standalone statement is acceptable only if the promise cannot reject unhandled.

```typescript
// ✅ unwrap() — the caller handles the rejection
onClick={() => {
  deleteTransaction(id)
    .unwrap()
    .then(() => { closeDrawer(); })
    .catch(() => { showError(); });
}}

// ❌ unhandled rejection
onClick={() => {
  void deleteTransaction(id).unwrap();
}}

// ❌ error silently dropped
onClick={() => {
  void deleteTransaction(id);
}}
```

The ESLint rules `no-void` and `@typescript-eslint/no-floating-promises` are **not** configured in this repo yet; follow this by convention until they are.
