# Decisions Log

## 2026-12-22 – 2026-12-23 — CI solo verifica, y cada aprobación cubre una fase
- El CI nunca despliega ni usa secretos reales: lee el paquete compartido con el token del propio job y toma Node de la versión del proyecto.
- `main` va a exigir el check en verde, también a administradores, sin exigir la rama al día.
- Un "go" aprueba solo la fase siguiente, con sus cambios mostrados antes; el modo automático no es aprobación.

## 2026-12-19 – 2026-12-22 — Herramientas de desarrollo: la mayor anterior con soporte, sin reglas nuevas
- Vite y Vitest van a la mayor anterior (7 y 4), que todavía recibe parches de seguridad, sin el cambio de empaquetador de la última; nunca `npm audit fix --force`.
- ESLint 10 con solo las dos reglas clásicas de hooks: las del compilador de React van en un ticket aparte (F7).
- Node 24 es la versión del proyecto y el CI, cuando exista, la toma de ahí; ninguna dependencia sube a una versión que exija un Node fuera del rango declarado.

## 2026-12-18 – 2026-12-19 — Migración al stack: paquete fijado, una sola API, Firebase mínimo, gráficos por un componente
- El paquete compartido se fija sin `^` y su token sale del entorno, nunca del repo (reemplaza el "aún no está publicado" del 2026-12-15); la moneda de un ingreso se lee siempre con su helper, porque los ingresos viejos no la tienen y eran en pesos.
- Una sola API de RTK Query, sin tags; Firebase arranca solo con Firestore, y Auth y Functions entran con su primer uso, el login.
- ECharts solo a través de un componente propio que el lint y los tipos hacen cumplir (un gráfico que use algo sin cargar no compila); la paleta la decide el primer gráfico real.

## 2026-12-19 — Sincronización del roadmap con Trello
- Corre al arrancar sesión en la máquina de Juan, no en CI: el roadmap no se versiona y solo existe en el checkout principal.
- Credenciales de solo lectura en el Llavero de macOS, pasadas solo al hook: nunca en archivos ni en el entorno de Claude.
- Todo o nada: si falla una consulta, no se cambia ninguna fila.
## 2026-12-18 — Router desde `react-router`, en modo declarativo
- Se importa de `react-router`, el paquete oficial de v7; `react-router-dom` es solo un re-export y se quita.
- El router sigue en modo declarativo: pasar a `createBrowserRouter` es un refactor aparte.
- Los avisos de desarrollo, incluidos 3 críticos, no llegan a producción y quedan para F5.

## 2026-12-16 — Logs de memoria versionados y ultra concisos
- Sesiones y decisiones viven versionadas en el repo para que cada commit deje rastro, como en el backend.
- Entradas de ≤ 3 bullets, solo resultados, las nuevas arriba: los logs del backend crecieron a cientos de líneas. Esta regla pisa los defaults de los comandos de commit.
- Sin hook ni contador de consolidación: se consolida a mano cuando haga falta.

## 2026-12-15 — Stack de tests fijo
- Vitest + React Testing Library (unidad/componentes), Playwright contra los emuladores de Firebase, Storybook; ningún otro runner.
- Cada herramienta se instala sola y con aprobación; la lógica pura que muestra números o fechas sale con su test.

## 2026-12-15 — Datos: lecturas directas de Firestore, escrituras por Functions
- El estado del servidor vive en RTK Query: lee Firestore en tiempo real, siempre filtrado por familia.
- Escribe solo vía Functions; el listener trae el cambio, así que las mutaciones no invalidan caché (si no, traería el resumen viejo y duplicaría lecturas).
- El navegador no calcula saldos: el backend escribe los resúmenes mensuales.

## 2026-12-15 — Paquete compartido desde el backend
- Tipos y helpers de dinero salen de un paquete que publica el CI del backend, para que la forma de los documentos coincida.
- Aún no está publicado: hasta entonces, nada de código que dependa de un modelo de dominio.
