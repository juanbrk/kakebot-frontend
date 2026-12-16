---
paths:
  - "src/components/**/*.tsx"
  - "src/pages/**/*.tsx"
  - "src/hooks/**/*.ts"
---

# File Structure Conventions

## Within a Component File (order matters)

```typescript
// 1. Imports: external packages (react included) sorted alphabetically, then internal
//    via the `@/` alias, then siblings. Always import from the concrete file — never
//    from a folder or an index (no barrels).
import type { Transaction } from '@juanbrk/kakebot-shared';
import { useCallback, useMemo, useState } from 'react';
import { useSearchTransactions } from '@/hooks/transactions/search-transactions.hook';
import type { TransactionListProps } from '@/types/transactions.types';

// 2. No inline types: props/state interfaces live in src/types/<domain>.types.ts
//    Exception: a provider's `({ children }: { children: ReactNode })`.

// 3. Constants
const DEFAULT_PAGE_SIZE = 25;

// 4. Component
export const TransactionList = ({ familyId, onSelect }: TransactionListProps) => {
  // 4a. Hooks (external first)
  const { data, isFetching } = useSearchTransactions({ familyId });

  // 4b. State
  const [selectedId, setSelectedId] = useState<string>();

  // 4c. Derived values / memoization
  const sorted = useMemo(
    () => data?.slice().sort((a, b) => b.date.getTime() - a.date.getTime()),
    [data],
  );

  // 4d. Callbacks
  const handleSelect = useCallback(
    (transaction: Transaction) => {
      setSelectedId(transaction.id);
      onSelect(transaction);
    },
    [onSelect],
  );

  // 4e. Effects

  // 4f. Render helpers (if complex)
  const renderItem = (transaction: Transaction) => (
    <li key={transaction.id} onClick={() => handleSelect(transaction)}>
      {transaction.description}
    </li>
  );

  // 4g. Main render
  if (isFetching) return <p>Cargando…</p>;
  return <ul>{sorted?.map(renderItem)}</ul>;
};

// 5. Helper components (at bottom). Pure helper functions go to src/helpers/<domain>/<name>.ts
const AmountBadge = ({ tone }: { tone: 'income' | 'expense' }) => (
  <span className={tone === 'income' ? 'text-green-600' : 'text-red-600'} />
);
```

## Hook File Structure

```typescript
// /src/hooks/[domain]/[action]-[entity].hook.ts

// The endpoint (Firestore queryFn filtering by familyId, plus onSnapshot) is defined
// once in the RTK Query slice file, e.g. src/store/transactions.api.ts.
import { useSearchTransactionsQuery } from '@/store/transactions.api';
import type { SearchTransactionsOptions } from '@/types/transactions.types';

/**
 * Fetches a family's transactions.
 *
 * @param options - familyId and enabled state. `familyId` always comes from the auth
 *   custom claim, never from props filled by the route, the URL or a form input.
 * @returns RTK Query result with transaction data
 */
export const useSearchTransactions = ({ familyId, enabled = true }: SearchTransactionsOptions = {}) =>
  useSearchTransactionsQuery({ familyId: familyId ?? '' }, { skip: !enabled || !familyId });

// No cache tags: onSnapshot keeps this endpoint current, and mutations never invalidate it
// (see "Writes" in architecture.md).
```

Hook files wrap the generated RTK Query hook (never re-export it: re-exports are barrel imports).

**Helper extraction threshold**: a single private utility function may live at the bottom of the hook file it serves. With 2 or more, or when reusable across hooks, move them to `src/helpers/[domain]/<name>.ts` and import that file directly.

## Type File Structure

```typescript
// /src/types/transactions.types.ts

import type { Transaction } from '@juanbrk/kakebot-shared'; // domain model: never redeclared here

// Hook options
export interface SearchTransactionsOptions { familyId?: string; enabled?: boolean }

// View models
export interface TransactionRowViewModel { transaction: Transaction; isSelected: boolean }

// Form values — separate for Create/Update
export interface UpdateTransactionFormValues { id: string; amount: number; description: string }
export interface CreateTransactionFormValues extends Omit<UpdateTransactionFormValues, 'id'> {
  familyId: string;
}
```
