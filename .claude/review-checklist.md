# Review checklist — KakeBot frontend

Lo lee `/audit-pr` (global). Adaptado del brief A–H de geoto-application: se quitan las partes
de Leaflet, del blueprint de mediciones, de `memory-decisions` y de `code-docs` (no existen
acá) y se suman Firestore/RTK Query, tests y cambios en las reglas. Cubre solo lo que los
hooks no ven: los hooks corren sobre las ediciones de Claude, no sobre lo que Juan escribe a
mano, y varios chequeos son semánticos. Reglas completas en `.claude/rules/`; cada ítem nombra
su fuente. Si este archivo y una regla no coinciden, gana la regla y la diferencia es un **m**
contra este checklist.

Severidad: **B** = rompe producción, pierde datos o viola un hard wall · **M** = viola una regla
escrita o deja un flujo trabado · **m** = mejora menor.

## Mechanical checks

| Check | Command | Falla = |
|---|---|---|
| Lint | `npm run lint` | B (`--max-warnings 0`: un warning también falla) |
| Tipos | `npm run type-check` | B. Línea base: falla en `main` por `src/services/api.ts(3,34)` (falta `vite-env.d.ts`) hasta el ticket de migración. Ese error es pre-existente, no hallazgo |
| Build | `npm run build` | B. Misma línea base que Tipos (`tsc` corre primero) |
| Tests | `npm run test` | B |

## Review

### A. Hard walls (`core/hard-walls.md`)
- Nada hardcodeado: tokens, API keys, credenciales de Firebase, `familyId`/UIDs → **B**.
- Config solo vía `import.meta.env.VITE_*`; ningún `.env*` (salvo `.env.example`) ni el token de
  `.npmrc` en el diff → **B**.
- Paquete nuevo en `package.json` sin aprobación en `TICKET.md` → **B**.
- Runner de tests fuera del stack fijo (Jest, Cypress, Puppeteer, Selenium) → **B**.
- Archivo cubierto por `.gitignore` en el diff (`TICKET.md`, `settings.local.json`) → **B**.
- Cambio fuera del alcance del ticket (limpieza, refactor de paso) → **M**.
- Bug fix y refactor en el mismo commit (`core/workflow.md`) → **M**.

### B. Firestore y RTK Query (`core/architecture.md`)
- Toda query nueva o modificada filtra por `familyId`, tomado del custom claim, no de un input ni
  de la URL. Sin el filtro, una familia lee datos de otra → **B**.
- La web nunca escribe a Firestore (`setDoc`, `updateDoc`, `addDoc`, `deleteDoc`, `writeBatch`,
  `runTransaction`): toda escritura va por una callable de Functions → **B**.
- Sin cálculo de balances ni totales en el navegador: salen de `monthly_summaries/{familyId}_{YYYY-MM}` → **M**.
- Endpoints alimentados por `onSnapshot` sin `providesTags`; mutations sin `invalidatesTags`.
  Invalidar refetchea antes de que termine el trigger y cachea el resumen viejo → **M**.
- `onCacheEntryAdded` desuscribe el `onSnapshot` después de `cacheEntryRemoved`. Si no lo hace,
  el listener queda vivo y sigue leyendo → **M**.
- Estado de UI (mes, ARS/USD, filtros) en slices; datos del servidor en RTK Query, nunca copiados
  a un slice → **M**.
- Valores derivados con `createSelector`, cada uno con su test unitario → **M**.
- Código nuevo sobre React Query, axios o `recharts` (en migración; lo existente no se marca) → **M**.

### C. Async (`conventions/async-patterns.md`)
- Guard de skeleton/carga con `isFetching` (o `currentData`) en toda query cuyo argumento puede
  cambiar. Con `isLoading` se ven los totales del mes anterior bajo la etiqueta del nuevo → **M**.
- Sin `refetchOnMountOrArgChange` para forzar un skeleton al reabrir un drawer/modal → **M**.
- Trigger de mutation en un callback: `.unwrap()` + `.catch()` (o `try`/`catch`). Un `void trigger()`
  pelado o un `.unwrap()` sin `.catch()` pierde el error → **M**.

### D. Código compartido y tipos (`core/architecture.md`, `conventions/types.md`)
- `parseArgentineAmount`, `formatARS`, `formatUSD` y los modelos de dominio (`User`, `Transaction`,
  `Category`, documentos de Firestore, inputs/outputs de callables) vienen de
  `@juanbrk/kakebot-shared`. Reimplementarlos o redeclararlos acá → **M**.
- Nada nuevo en `src/types/index.ts` (legacy) → **M**.
- Tipos solo-frontend (props, form values, view models, opciones de hooks, inputs de mutation,
  shapes de respuesta) en `src/types/[dominio].types.ts`, nunca inline en un `.tsx` ni en el
  archivo del hook. Excepciones (`types.md` §Allowed locally): el `{ children }: { children: ReactNode }`
  de un provider y los shapes privados sin reuso (p. ej. el tipo de un comparador usado en una
  sola función); un hit del grep que sea uno de esos no es hallazgo → **M**.
  Detección en cada `.tsx` cambiado: `grep -nE "^(interface |export interface |type [A-Z][A-Za-z0-9]+ ?=)" <archivo>`.
- `any` en un `*.types.ts`: buscar primero una alternativa tipada (genérico, type guard,
  intersección); solo es hallazgo si ninguna encaja → **m**.

### E. Imports y estructura (`core/architecture.md` §No barrel imports, `conventions/structure.md`)
- Import relativo a una carpeta (`../types`, `./hooks`): ESLint no lo distingue de un archivo → **M**.
- Carpeta top-level nueva en `src/` (p. ej. `src/store/`) sin sumarla a `no-restricted-imports` en
  `.eslintrc.cjs` → **M**.
- Alias nuevo o cambiado: `vite.config.ts` y `tsconfig.json` sincronizados; solo `@/*` → **M**.
- Orden en un componente: imports (externos, `@/`, hermanos) → constantes → hooks → estado →
  derivados → callbacks → effects → render helpers → render; subcomponentes privados al final.
  Funciones puras en `src/helpers/[dominio]/[nombre].ts`, no al final del componente → **m**.
- Hook en `src/hooks/[dominio]/[accion]-[entidad].hook.ts`, uno por archivo, envuelve el hook
  generado de RTK Query (nunca lo re-exporta) y tiene JSDoc. Con 2+ helpers privados, van a
  `src/helpers/` → **M**.
- Gráficos solo a través del wrapper único de ECharts; nunca `echarts` importado en una página → **M**.
- Formularios con `react-hook-form` + `zod`; fechas con `date-fns` → **m**.

### F. Nombres (`conventions/naming.md`)
- Booleanos `is/has/can/should`; handlers `handle*`/`on*`; getters `get*`; render helpers
  `render*`; componentes en PascalCase con sustantivo; hooks `use[Accion][Entidad]`; providers
  `[Entidad]Provider`; props `[Componente]Props`; constantes de módulo en UPPER_SNAKE_CASE → **m**.
- Form values `[Accion][Dominio]FormValues`, separados para Create/Update (`types.md`) → **m**.

### G. Tests (`core/hard-walls.md` §Code Standards, `core/workflow.md`)
- Toda lógica pura nueva o modificada que produce un número o una fecha visible (límites de mes,
  porcentajes, parseo, formato) trae su test unitario en el mismo diff → **M**. Los totales no se
  calculan acá (ver B).
- Helper de fechas que depende de la zona del proceso en vez de nombrar `America/Argentina/Buenos_Aires`
  (los tests corren en UTC y no lo ven), o cuyo test no cubre un instante cerca de la medianoche UTC → **M**.
- Test fuera de `[nombre].test.ts(x)` junto al archivo que prueba (`conventions/naming.md`) → **m**.
  Excepción: `src/test/` guarda el setup compartido y los tests del propio entorno (p. ej.
  `timezone.test.ts`); un test de entorno ahí no es hallazgo, un test de un componente o helper sí.
- Bug de lógica: el diff trae el test que falla antes del fix → **M**.

### H. Cambios en `.claude/` o `CLAUDE.md`
- Ninguna regla contradice a otra ni al stack de `core/architecture.md`; si hay contradicción, gana
  `hard-walls.md` → **M**.
- Los globs de `paths:` del frontmatter apuntan a rutas reales o planificadas en las reglas → **M**.
- El índice de `CLAUDE.md` (reglas, hooks, comandos) coincide con lo que existe → **m**.
- Hook nuevo o renombrado: cableado en `settings.example.json` además de `settings.local.json` → **M**.

### I. DRY (una pasada sobre todo el diff)
Solo si se cumple todo esto: las líneas están en el diff, el arreglo es mecánico (extraer o
unificar, sin cambio de comportamiento) y los bloques son estructuralmente iguales (5+ líneas, o
el mismo patrón en varios lugares). Máximo 3, el de más impacto primero → **m**.

### Lo que los hooks solo avisan, y solo en ediciones de Claude
`warn-is-loading` y `warn-any-in-types` son avisos que nunca bloquean, y no corren sobre código
escrito a mano. Por eso los ítems de C (`isLoading`) y D (`any`) se revisan igual.

## Do not review

- Lo que ya cubren `tsc` y ESLint en los mechanical checks: errores de tipos, variables sin usar,
  `export * from`, re-exports, imports de `index` o de las carpetas alias (`@/types`, `@/hooks`…).
- Estilo de formato: comillas, indentación, largo de línea, espaciado.
- Código existente sobre React Query, axios, `recharts` o `@shared/*` que el diff no toca: lo
  migra el ticket de migración.
- Lo que `TICKET.md` manda explícitamente a `Diferido`.
- Contenido de `TICKET.md` (es local y no se commitea).
