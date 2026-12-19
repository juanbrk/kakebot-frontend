import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';

/**
 * Única API slice de RTK Query. Cada dominio suma sus endpoints con `api.injectEndpoints`
 * en su propio archivo (`src/store/<dominio>.api.ts`).
 *
 * - Lecturas: Firestore con `queryFn` + `onCacheEntryAdded` y `onSnapshot`; el handler se
 *   desuscribe después de `await cacheEntryRemoved`. Toda query filtra por el `familyId`
 *   del custom claim.
 * - Escrituras: solo Functions callable.
 * - Sin `tagTypes`: el snapshot trae el cambio (ver "Writes" en `.claude/rules/core/architecture.md`).
 */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fakeBaseQuery(),
  endpoints: () => ({}),
});
