---
paths:
  - "src/hooks/**/*.ts"
  - "src/types/**/*.ts"
  - "src/helpers/**"
---

# Type Definition Organization

## File Structure

All types are centralized by domain in `src/types/[domain].types.ts`. **No barrels**: no `index.ts` in `src/types/` re-exporting domains, and no `export * from` / `export * as X from`. Each type is imported from the file that defines it.

```typescript
// ✅ Correct — import the type from its own file
import type { TransactionListProps } from '@/types/transactions.types';
import type { Paginated } from '@/types/shared.types';

// ❌ Wrong — barrel / folder import
import type { TransactionListProps } from '@/types';
import { Transactions } from '@/types';
```

When two domains export the same name, alias at the import: `import type { CategoryOption as BudgetCategoryOption } from '@/types/budgets.types'`.

## Type Patterns

```typescript
// Domain models come from the shared package; never redeclare them here
import type { Transaction } from '@juanbrk/kakebot-shared';

// View models - frontend-only shapes built for the UI
export interface TransactionRowViewModel {
  transaction: Transaction;
  isSelected: boolean;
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
type SetData = { type: 'setData'; payload: Transaction[] };
export type TransactionActions = SetLoading | SetData;
```

## Where to Place New Types

Before declaring a new type or interface anywhere, check whether it belongs in `src/types/`.

**Rule**: if `@juanbrk/kakebot-shared` exports the type (domain entities such as `Transaction`, Firestore document shapes, callable Function inputs and outputs), import it from the package and never redeclare it here. Otherwise, if the type models a form value, component props, a view model, or a shared data structure, define it in `src/types/[domain].types.ts` first and import it from there. Do NOT declare it locally in whichever file needs it first.

**Applies to hook files too**: mutation inputs, query response shapes and batch result types are API contracts; they come from the package or, if it does not export them, from `src/types/[domain].types.ts`, even when they look hook-only. Do not declare them inline or re-export them from the hook file.

**Allowed locally**: private implementation shapes with zero reuse surface (e.g. a comparator type used only inside one function), and a provider's `{ children }: { children: ReactNode }`.
