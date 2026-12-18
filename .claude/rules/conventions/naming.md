---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/hooks/**/*.ts"
  - "src/types/**/*.ts"
  - "src/helpers/**"
---

# Naming Conventions

## Variables & Functions

| Type              | Convention                          | Examples                                          |
| ----------------- | ----------------------------------- | ------------------------------------------------- |
| Local variables   | camelCase                           | `selectedCategoryId`, `monthlyTotal`              |
| Module constants  | UPPER_SNAKE_CASE                    | `DEFAULT_PAGE_SIZE`, `DEFAULT_CURRENCY`           |
| Boolean variables | `is`, `has`, `can`, `should` prefix | `isActive`, `hasBudget`, `canDelete`              |
| Event handlers    | `handle[Event]` or `on[Event]`      | `handleClick`, `onSubmit`, `onTransactionSelect`  |
| Getters           | `get[Thing]`                        | `getCategoryById`, `getMonthlyTotal`              |
| Render helpers    | `render[Thing]`                     | `renderTableHeaders`, `renderPagination`          |

## React-Specific

```typescript
// Components: PascalCase, noun-based
export const TransactionListItem = () => {};

// Hooks: use[Action][Entity]
export const useSearchTransactions = () => {};

// Context providers: [Entity]Provider
export const FamilyProvider = () => {};

// Props interfaces: ComponentNameProps, declared in src/types/<domain>.types.ts
export interface TransactionListProps {
  transactions: Transaction[]; // from @juanbrk/kakebot-shared
  onTransactionSelect: (id: string) => void;
}
```

## Files

| Kind       | Pattern                                      | Example                                  |
| ---------- | -------------------------------------------- | ---------------------------------------- |
| Hook       | `src/hooks/[domain]/[action]-[entity].hook.ts` | `hooks/transactions/search-transactions.hook.ts` |
| Types      | `src/types/[domain].types.ts`                | `types/transactions.types.ts`            |
| Helper     | `src/helpers/[domain]/[name].ts`             | `helpers/transactions/format-amount.ts`  |
| Test       | `[name].test.ts(x)` next to the file it tests | `components/Layout.test.tsx`            |
| Test (env) | `src/test/[name].test.ts`: only tests of the test environment itself; `src/test/` also holds the shared setup | `test/timezone.test.ts` |
