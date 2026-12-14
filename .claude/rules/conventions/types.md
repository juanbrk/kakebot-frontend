---
paths:
  - "src/hooks/**/*.ts"
  - "src/types/**/*.ts"
  - "src/helpers/**"
---

# Type Definition Organization

## File Structure

All types are centralized by domain in `src/types/[domain].types.ts`. **No barrels**: there is no `src/types/index.ts` re-exporting domains, and no `export * from` / `export * as X from`. Each type is imported from the file that defines it.

```typescript
// ✅ Correct — import the type from its own file
import type { TransactionDTO } from '@/types/transactions.types';
import type { Paginated } from '@/types/shared.types';

// ❌ Wrong — barrel / folder import
import type { TransactionDTO } from '@/types';
import { Transactions } from '@/types';
```

When two domains export the same name, alias at the import: `import type { CategoryDTO as BudgetCategoryDTO } from '@/types/budgets.types'`.

## Type Patterns

```typescript
// DTOs - represent API responses
export interface TransactionDTO {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  currency: 'ARS' | 'USD';
}

// Form Values - separate for Create/Update
export interface UpdateTransactionFormValues {
  id: string;
  amount: number;
}

export interface CreateTransactionFormValues extends Omit<UpdateTransactionFormValues, 'id'> {
  familyId: string; // Only required on create
}

// Discriminated unions for reducer actions
type SetLoading = { type: 'setLoading' };
type SetData = { type: 'setData'; payload: TransactionDTO[] };
export type TransactionActions = SetLoading | SetData;
```

## Where to Place New Types

Before declaring a new type or interface anywhere, check whether it belongs in `src/types/`.

**Rule**: if the type models an API shape, a DTO field, a domain entity, a form value, component props, or a shared data structure, define it in `src/types/[domain].types.ts` first and import it from there. Do NOT declare it locally in whichever file needs it first.

**Applies to hook files too**: mutation inputs, query response shapes and batch result types are API contracts; they belong in `src/types/[domain].types.ts` even when they look hook-only. Do not declare them inline or re-export them from the hook file.

**Allowed locally**: private implementation shapes with zero reuse surface (e.g. a comparator type used only inside one function), and a provider's `{ children }: { children: ReactNode }`.

## Existing `src/types/index.ts`

It is currently a single definitions file (not a re-export barrel). Do not add re-exports to it; new domain types go in their own `[domain].types.ts`. Splitting the existing file is tracked as a separate tech-debt ticket.
