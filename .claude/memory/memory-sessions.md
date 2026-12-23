# Session Log

## 2026-12-22 – 2026-12-23: CI que verifica cada PR

### Completado
- Cada PR y cada push a `main` corre instalación limpia, lint, tipos, tests y build en GitHub, sin desplegar nada; todo verde en local y en la primera corrida en GitHub.
- Las reglas aclaran que cada aprobación cubre solo la fase siguiente y que la memoria se actualiza sin pedir permiso.

### Pendiente
- Proteger `main` y probar que un PR con error queda bloqueado.

## 2026-12-19 – 2026-12-22: Herramientas de desarrollo sin vulnerabilidades (F5)

### Completado
- Vite, Vitest, ESLint y el entorno de los tests en versiones con soporte: `npm audit` completo en 0 (eran 16, 3 críticas, más un aviso nuevo del entorno de tests); tests, lint y tipos verdes, y la app arranca sin errores.
- El lint pasa a la configuración nueva con las mismas reglas propias, probadas con casos que fallan y que pasan; la versión de Node queda declarada; revisión técnica y auditoría cerradas, y las reglas nuevas de hooks tienen su ticket (F7).

### Pendiente
- Nota del PR; el aviso de tamaño del bundle y el CI quedan diferidos.

## 2026-12-18 – 2026-12-19: La web pasa a Redux Toolkit, RTK Query y Firebase (F2)

### Completado
- Paquete compartido con versión exacta (acceso de Actions concedido, todavía sin CI que lo use); React Query, axios y recharts fuera; store con RTK Query y Firebase (solo Firestore); type-check y build limpios por primera vez.
- Gráficos solo a través de un componente propio de ECharts, que el lint y los tipos hacen cumplir; tipos locales borrados y reglas al día con el paquete; un worktree nuevo conserva su configuración aunque falle la instalación; la app pasó el chequeo en el navegador.

### Pendiente
- Ninguno: los criterios del ticket están cumplidos; el bundle de 690 kB queda diferido.

## 2026-12-18 – 2026-12-19: El roadmap se sincroniza solo con la lista HECHO de Trello

### Completado
- Al abrir una sesión, las filas pendientes del roadmap cuya tarjeta ya está en HECHO pasan a Hecho y se avisa para revisar impacto; probado con Trello real.
- Sin credenciales, sin red, con error de la API o sin la tabla ID/Trello/Estado: un aviso de una línea y el roadmap queda intacto. Revisión técnica y del PR aprobadas.

### Pendiente
- Tras el merge, activar el hook en el checkout principal.
## 2026-12-18: Producción sin vulnerabilidades conocidas (F4)

### Completado
- Router en react-router 7 y validación en zod 4 (con resolvers 7): `npm audit --omit=dev` en 0, sin avisos de future flags y la navegación probada en el navegador.

### Pendiente
- Nota del PR (revisión técnica y auditoría aprobadas); los 16 avisos de desarrollo (3 críticos) quedan para F5.

## 2026-12-16 – 2026-12-17: Logs de memoria concisos de sesiones y decisiones

### Completado
- Logs de sesiones y decisiones versionados, con PR #1 y las 3 decisiones del stack; regla de concisión aplicada a ambos logs, con entradas nuevas arriba.
- Auto-memorias corregidas; revisión del PR aprobada.

### Pendiente
- Nota del PR y una corrección menor en el checklist de revisión.

## 2026-12-15 – 2026-12-16: Reglas alineadas con el stack decidido (PR #1)

### Completado
- Reglas del proyecto alineadas con el stack: tests, RTK Query sobre Firestore y ECharts, sin contradicciones entre sí.
- Checklist de revisión de PR agregado; el paquete compartido figura como no publicado.
- Mergeado a main en PR #1.
