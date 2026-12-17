# Handoff DB

## Entregado

- Modelo PostgreSQL Prisma con las siete entidades del contrato y migración inicial.
- Esquema SQLite local, catálogo base de ejercicios, inicialización Expo SQLite y repositorios de ejercicios, rutinas, sesiones y series.
- Contrato de datos y de sincronización futura en `docs/data-contract.md`.

## Pendiente para otros roles

- **Back:** crear el usuario autenticado y endpoints DTO para estas entidades; aceptar UUID cliente; definir política de conflicto/tombstones y validar el propietario en cada operación. Configurar `DATABASE_URL` por entorno (no hay `.env.example` dentro de la zona DB).
- **Diseño:** suministrar o seleccionar `userId` después de la autenticación para crear rutinas y sesiones; consumir los repositorios mediante la base SQLite inicializada.
- **Testing:** añadir pruebas de repositorios y restricciones/flujo de serie cuando exista la infraestructura del proyecto.

## Nota de integración

El workspace no contiene `package.json` ni configuración del proyecto. No se instalaron dependencias ni se ejecutaron builds/comandos de proyecto. `mobile/db/database.ts` contiene la inicialización de Expo SQLite y su DDL refleja `mobile/db/schema.sql`; al evolucionar el esquema hay que mantener ambos alineados. No se creó `.env.example` porque estaría fuera de la zona DB.

## Revisión de Testing

- **Restricciones distintas entre motores:** `mobile/db/schema.sql` valida `SetEntry.setNumber > 0`, `reps > 0`, `weightKg >= 0` y descansos no negativos; `api/prisma/schema.prisma` no declara restricciones equivalentes. Prisma/DB PostgreSQL pueden aceptar valores que SQLite rechaza. Antes de habilitar API/sincronización, acordar validación común (incluyendo `RoutineExercise.targetSets` y `restSecs`) y probarla en ambos motores.
- **Formato de ID inconsistente con el contrato:** `mobile/db/repositories/ids.ts` genera UUID v4 y `docs/data-contract.md` describe UUID de cliente, mientras que los siete modelos Prisma usan `@default(cuid())`. Los IDs enviados por el cliente pueden persistirse porque los campos son `String`, pero altas creadas sin ID por Prisma reciben CUID. Confirmar si CUID también es válido para entidades remotas o cambiar la estrategia antes de fijar el contrato de API.
- **Sin incidencia estática en nombres de columnas:** los nombres de columnas/referencias revisados coinciden entre Prisma, SQL local y repositorios; todos los registros incluyen `updatedAt` y las operaciones de actualización existentes lo escriben. Las FKs y políticas de borrado (cascada/restricción) locales corresponden a Prisma. `database.ts` importa `openDatabaseAsync` y el tipo `SQLiteDatabase` desde `expo-sqlite`, pero sin manifiesto/dependencias no fue posible confirmar resolución ni compatibilidad con la versión instalada.
- **Limitación de validación:** no hay `package.json`, configuración de test ni tests en el workspace. Testing documentó los casos en `docs/test-plan.md`; no ejecutó builds, instaló dependencias ni añadió pruebas que no puedan correrse. Diseño sí implementó el temporizador en componentes/pantalla; queda pendiente la validación en runtime y el contrato para conservar su estado al reanudar.

## Entrega de Diseño móvil

- Se añadieron rutas Expo Router para rutinas, creación de rutina, sesión activa e historial, además de componentes compartidos de tema, acceso a SQLite y temporizador.
- El perfil local provisional se inserta en SQLite con ID fijo `00000000-0000-4000-8000-000000000099` y correo `local@gymrats.local`; no representa autenticación. Back/Producto debe decidir cómo migrar o asociar esos datos cuando exista identidad real.
- Al confirmar una serie, el tiempo transcurrido desde la confirmación anterior se guarda en `SetEntry.restSecs`; en la primera serie queda `null` porque no hay descanso anterior que medir. La confirmación registra `completedAt` al guardar la serie y después inicia el descanso siguiente. Omitir el descanso lo detiene sin alterar el tiempo real transcurrido.
- Los ajustes objetivo de series/descanso de rutina no tienen una relación persistida con `Workout`; durante la apertura inicial se leen por `routineId` de navegación y, al reanudar sin ese parámetro, se usan 3 series y 90 segundos. DB debe proponer cómo persistir esos ajustes en una sesión.
- Como faltan `package.json` y configuración Expo, no se instalaron dependencias ni se verificó la configuración requerida por Expo Router (`expo-router` y su integración de entrada/plugin). Testing debe realizar la validación del flujo según su plan; Diseño no ejecutó tests.

## Entrega de Back: esqueleto API

- **Implementado en `api/src/`:** bootstrap NestJS con validación global estricta, módulos/controladores/servicios de ejercicios, rutinas, workouts y series; DTOs class-validator y tipos de dominio alineados con Prisma/contrato. Las rutas implementadas son `GET/POST /exercises`, `GET/POST /routines`, `GET/POST /routines/:id/exercises`, `GET/POST /workouts`, `GET/POST /workouts/:id/exercises` y `GET/POST /sets`.
- **Persistencia:** servicios in-memory volátiles para este esqueleto. Se aceptan IDs UUID v4 del cliente; `updatedAt` se conserva si se envía y, si falta, se asigna al crear. La creación de series requiere `reps`, `weightKg`, `setNumber` y `completedAt`; `restSecs` admite valor no negativo, `null` u omisión. Los campos numéricos validan los límites del almacenamiento local.
- **Alcance pendiente:** no se implementaron autenticación/autorización, filtrado seguro por identidad, sincronización/tombstones, CRUD de actualización/borrado ni Prisma Client. Los filtros `userId`/`ownerId` son parámetros de consulta, no controles de acceso; no exponer datos a clientes hasta añadir autenticación y scoping del lado servidor.
- **Integración pendiente:** el workspace no tiene `package.json`, `tsconfig.json`, configuración Nest ni dependencias instaladas; no se instalaron paquetes ni se ejecutaron builds/comandos. Para integrar, añadir `@nestjs/common`, `@nestjs/core`, `class-validator`, `class-transformer`, el adaptador HTTP y tipos/runtime Node requeridos por el proyecto, y configurar el compilador con `strict: true`. No se creó configuración ni se añadió `.env.example`.

## Revisión estática de Testing (2026-12-13)

No se ejecutaron builds, comandos ni pruebas de runtime: no existe `package.json`, configuración de compilación o runner en el workspace. No se midió el objetivo de registrar una serie en menos de cinco segundos. Los casos de regresión e integración están en `docs/test-plan.md`.

### Fallos observados / riesgos reproducibles

- **Reanudación pierde los ajustes de rutina:** el inicio desde Rutinas pasa `routineId`, pero los botones de reanudar en Rutinas e Historial solo pasan `workoutId`. `session/[workoutId].tsx` usa `3` series y `90` segundos si falta `routineId`; por tanto, una rutina con valores personalizados vuelve a esos valores al reanudar. Probar inicio → salir/volver a Rutinas o Historial → reanudar y comparar los ajustes.
- **El tiempo de descanso no sobrevive al cierre de la app:** `useRestTimer` guarda `startedAt` únicamente en un `useRef`. Si se cierra/reinicia la app durante el descanso, la sesión local sigue activa, pero el temporizador vuelve a su estado inicial; confirmar luego guarda `restSecs: null` aunque hubo descanso. El contador visual tampoco puede recuperar el intervalo anterior.
- **Guardados multi-inserción no son atómicos:** `saveRoutine` crea la rutina y luego inserta cada ejercicio en escrituras separadas; `startRoutine` crea el workout y añade sus ejercicios en un bucle. Si una inserción intermedia falla, el padre y parte de sus hijos quedan persistidos aunque la UI informa error. Reintentar puede generar rutinas/sesiones duplicadas o dejar una sesión parcial activa. Se requiere transacción/compensación o un flujo de recuperación y prueba con fallo inducido.
- **Paridad de validación incompleta:** SQLite permite `RoutineExercise.targetSets = 0` (no hay `CHECK`); el DTO Back rechaza ese valor. Por otro lado, SQLite sí rechaza rangos inválidos de `SetEntry` y `restSecs`, mientras el esquema Prisma no declara esas restricciones. Las validaciones DTO cubren parte de los casos al pasar por HTTP, pero no garantizan la misma integridad para escrituras directas a PostgreSQL/Prisma.
- **Integración Back–Diseño y SQLite–API bloqueada:** Diseño solo usa repositorios SQLite; no hay cliente HTTP en `mobile/`. Back mantiene estado en mapas en memoria y no usa Prisma, y faltan endpoints de edición/borrado que sí existen en algunos repositorios locales. Por ello no se puede validar lectura/escritura compartida, persistencia tras reiniciar API, ni equivalencia de errores/FKs entre las capas. No habilitar sincronización con los servicios actuales.
- **Contrato UUID:** las entidades locales generan UUID v4 y los DTO requieren UUID v4, pero Prisma tiene `@default(cuid())`. Los IDs enviados por cliente cumplen el DTO; una entidad creada por Prisma sin ID podría producir un valor que el API rechace después. Acordar un único generador/formato antes de integración.

### Alcance de repositorios revisado

- Estáticamente, las operaciones disponibles cubren altas/listados y las ediciones/borrados descritos en el contrato de datos; parámetros SQL son enlazados, los repositorios escriben `updatedAt` en las actualizaciones existentes y el DDL SQLite habilita FKs en la inicialización. No se pudo comprobar el comportamiento de Expo SQLite en runtime.
- Los IDs locales tienen forma UUID v4 por construcción del generador, pero no se midieron colisiones ni se probó la persistencia. El esquema/migración Prisma y SQLite comparten entidades, columnas, claves y acciones de FK; persisten las diferencias de checks y formato de ID indicadas arriba.
- El temporizador inicia tras completar con éxito la escritura de una serie; la primera serie guarda `restSecs: null`, y series posteriores consultan el tiempo transcurrido. La revisión de código no demuestra latencia inferior a cinco segundos ni comportamiento real de navegación/background.
- No se modificó código de producción ni esquema. Archivos de Testing tocados: `docs/test-plan.md` y `docs/handoff.md`.

## Paso 1: scaffolding real (2026-12-13)

- Se generaron los proyectos Expo SDK 58 con Expo Router y NestJS 12 sin reemplazar `mobile/app/`, `mobile/components/`, `mobile/db/`, `api/src/` ni `api/prisma/`. Se añadieron manifiestos, lockfiles, configuración TypeScript estricta y configuración base de Expo/Nest.
- Dependencias instaladas: `expo-sqlite` compatible con el SDK; dependencias Expo/React Native y Expo Router; `class-validator`, `class-transformer`, `prisma` y `@prisma/client`, además de las dependencias generadas por Nest.
- Se creó `api/.env.example` con `DATABASE_URL=` vacío. Se añadió `.gitignore` para dependencias, salidas de build y secretos, conservando el ejemplo de entorno.
- Se añadió el script `typecheck` a ambos manifiestos para ejecutar `tsc --noEmit`.
- **TypeScript antes/después:** móvil 0 → 0 errores. API: la primera ejecución dio 3 diagnósticos de configuración; corregida la configuración, aparecieron 6 errores TS1272 en tipos de retorno usados por controladores decorados. Tras corregir los imports de tipos, móvil y API finalizan con 0 errores.
- `npm install` reportó 3 vulnerabilidades moderadas en móvil y 11 en API (4 bajas, 1 moderada y 6 altas). En API npm 11 avisó que los scripts de instalación de Prisma (`@prisma/client`, `prisma`, `@prisma/engines`) no están autorizados y no los ejecutó; el typecheck no depende de esos scripts. Revisar antes de generar el cliente o ejecutar Prisma CLI.
- Paso 2 (contrato DB), Paso 3 (temporizador/transacciones) y Paso 4 (tests) siguen pendientes de confirmación; no se iniciaron en esta ronda.

## Solicitud de DB para el diseño semanal (2026-12-13)

- El autor eligió una rutina independiente por día, con una lista propia de ejercicios para cada uno de los siete días (`L, M, M, J, V, S, D`).
- El contrato actual no asocia `Routine` a un día de la semana. DB debe proponer cómo persistir la asignación en Prisma y SQLite, incluyendo la política para varios planes en un día o un mismo plan reutilizado en varios días.
- El autor decidió diseñar primero el front y conectar la persistencia después. Diseño implementa selector/catálogo con estado temporal en pantalla; DB debe definir el contrato antes de guardar o restaurar esas asignaciones.
- La UI inicial vive en `mobile/components/RoutinePlanner.tsx` y `mobile/app/index.tsx`. El catálogo de ejercicios se lee del repositorio existente; las listas por día no se escriben en SQLite.

## Entrega de Diseño: Registro y Rutinas (2026-12-16)

- **Pantalla de Registro (`mobile/app/register.tsx`):** pantalla local sin barra de pestañas. Campos nombre (obligatorio, máx. 30), peso kg opcional (20-300) y altura cm opcional (100-250), teclado numérico para peso/altura. Validación inline en texto rojo bajo el campo; "Continuar" deshabilitado (opacidad 40 %) hasta que el nombre sea válido. Al continuar guarda el perfil local y navega a `/routine/new?onboarding=1`.
- **Pantalla de Rutinas (`mobile/components/RoutineEditor.tsx`, usada por `mobile/app/index.tsx` y `mobile/app/routine/new.tsx`):** selector de 7 días (L, M, X, J, V, S, D) con selección múltiple (mínimo 1, máximo 7). Estado no seleccionado: grafito/borde acero/texto secundario; seleccionado: fondo rojo/texto blanco. Al quitar un día con ejercicios pide confirmación antes de vaciarlo. Selector horizontal de días elegidos para ver/editar ejercicios por día. Lista de ejercicios con separador fino, número de orden, nombre, resumen `series x reps · peso` e icono de opciones (reordenar subir/bajar y quitar). Tocar la fila abre panel inferior para editar series, repeticiones y peso objetivo (sin descanso). Añadir ejercicio abre panel con búsqueda y filtro por grupo muscular (chips) leyendo el catálogo por `exerciseRepository`. "Guardar rutina" activo solo si hay al menos 1 día y todos los días elegidos tienen al menos 1 ejercicio; días incompletos se marcan en discreto.
- **Navegación de primer uso:** `mobile/app/index.tsx` comprueba perfil local; si no existe redirige a `/register`. Tras registro navega al editor de rutina (`/routine/new?onboarding=1`).
- **Componentes/tokens:** se ajustó `mobile/components/ui.tsx` para alinear botón principal (alto 48, ancho completo) y secundario (alto 44, borde acero). Se añadieron tokens de apoyo en `mobile/components/theme.ts` (`overlay`, `overlaySoft`, dimensiones de input/fila/icono) sin cambiar la paleta.

### Pendiente / notas para DB (no implementado por zona)

- **Perfil local:** se guarda en almacenamiento local (`expo-sqlite/kv-store`) mediante `mobile/lib/profileRepository.ts` (nombre, peso, altura). No existe tabla/contrato de perfil en Prisma/SQLite; cuando DB defina el modelo, conectar esta pantalla al repositorio definitivo.
- **Rutina por día (RoutineDay):** el diseño requiere asignación por día de semana. El esquema actual no modela `RoutineDay` ni targets por serie/reps/peso en la forma del flujo nuevo. Por eso el editor guarda un borrador local en `mobile/lib/routineDraftRepository.ts` (clave local) y **no persiste en SQLite**. DB debe definir contrato (RoutineDay, targetReps, targetWeightKg/objetivo, política de días) y exponer repositorios transaccionales; luego conectar `RoutineEditor.handleSave()` a una transacción real.
- **Guardar rutina en transacción:** pendiente de conexión DB. El guardado actual del borrador es una escritura atómica de almacenamiento local; no reemplaza la transacción SQLite requerida por el contrato.
- **`RoutinePlanner.tsx`:** queda el componente anterior en `mobile/components/` (sin uso por las rutas nuevas). No se eliminó para evitar borrar trabajo previo fuera de esta tarea.
- **Reordenar por arrastre:** se implementó reordenar con menú (Subir/Bajar) y quitar desde el icono `≡`; el gesto de arrastrar queda como mejora si se confirma dependencia/UX.

## Entrega de DB: catálogo inicial de ejercicios (2026-12-16)

- **Semilla:** se usó `mobile/db/seed/exercises.seed.ts` como fuente (sin modificar IDs ni nombres). `CATALOG_VERSION = 1`, 100 ejercicios con `id`, `name`, `zone`, `muscle`.
- **Contrato/Esquema:** se agregó `zone` y `muscle` a `Exercise` en SQLite (`mobile/db/schema.sql`) y Prisma (`api/prisma/schema.prisma`), más índice por `zone` y tabla `CatalogMeta` (`key`, `value`) para versión de catálogo. Se documentó en `docs/data-contract.md`.
- **Migración Prisma:** `api/prisma/migrations/20261216000000_exercise_catalog/migration.sql`.
- **Inicialización SQLite (`mobile/db/database.ts`):** asegura columnas `zone`/`muscle` para bases existentes, elimina los 8 ejercicios de ejemplo legacy solo si `isCustom = 0`, e inserta ejercicios faltantes por `id` (`INSERT OR IGNORE`) dentro de una transacción (`withTransactionAsync`). Guarda `CATALOG_VERSION` en `CatalogMeta`. Idempotente.
- **Tipos/repositorio:** `mobile/db/types.ts` incluye `zone` y `muscle`. `mobile/db/repositories/exerciseRepository.ts` expone `listExercises()`, `listExercisesByZone(zone)`, `searchExercisesByName(query)`, además de `get/create/update/delete`.
- **Pantallas:** no se tocaron pantallas. El editor de rutina sigue usando `listExercises()` y `muscleGroup` para mostrar/filtrar; la conexión a `zone`/búsqueda por repo queda lista para cuando Diseño lo integre.

### Notas
- `muscleGroup` se mantiene por compatibilidad y se rellena con `muscle` para la semilla.
- No se migraron datos reales (no había requerimiento); solo se reemplazan los 8 ejemplos legacy.

## Entrega de DB: contrato de rutinas por día + guardado listo (2026-12-16)

- **Contrato aplicado (Prisma + SQLite alineados):**
  - `User` perfil local: `name`, `email?`, `weightKg?`, `heightCm?` (sin auth).
  - `Exercise`: `zone`, `muscle`, `muscleGroup` (compatibilidad).
  - Nueva `RoutineDay` (`id` UUID, `routineId`, `weekday` 1..7, `updatedAt`, unique `routineId+weekday`).
  - `RoutineExercise` ahora cuelga de `RoutineDay` (no de `Routine`) con `order`, `targetSets`, `targetReps`, `targetWeightKg` (sin descanso).
  - `Workout`: `routineDayId?` y `restTargetSecs` (NULL o 60..300).
  - `SetEntry`: `isCompleted` default false, `completedAt?`, `restSecs?`.
  - IDs UUID cliente y `updatedAt` en tablas de entidad. CHECKs alineados (setNumber/reps/order/targets/rest/weight).
  - No hay datos reales: esquema reemplazado (migración Prisma nueva + reset de esquema local en `initializeDatabase` cuando detecta esquema previo).
- **Catálogo:** `mobile/db/seed/exercises.seed.ts` integrado sin cambiar IDs/nombres; inserción idempotente por `id` dentro de transacción al iniciar; guarda `CATALOG_VERSION` en `CatalogMeta`; elimina 8 ejercicios legacy solo si `isCustom=0`.
- **Repositorios (única vía de acceso):**
  - `mobile/db/repositories/userRepository.ts`: obtener/crear/upsert perfil local.
  - `mobile/db/repositories/exerciseRepository.ts`: listar, filtrar por zona, buscar por nombre (+ CRUD custom existente).
  - `mobile/db/repositories/routineRepository.ts`: listar rutinas, obtener rutina con días y ejercicios, guardar/actualizar rutina completa en UNA transacción, borrar rutina, obtener rutina del día por weekday.
  - `mobile/db/repositories/workoutRepository.ts` y `setEntryRepository.ts` adaptados al nuevo contrato (`routineDayId/restTargetSecs`, `isCompleted/completedAt`).
- **Pantallas:** no se tocaron pantallas como feature; solo se hizo un ajuste mínimo de compatibilidad en `mobile/app/session/[workoutId].tsx` para compilar contra el nuevo contrato de rutinas/series (sigue siendo flujo legado pendiente de rediseño de Entrenamiento).
- **Pendiente para Diseño:** conectar `RoutineEditor` (hoy guarda borrador local en kv-store) a `routineRepository.saveRoutine()` usando un `userId`/perfil local; conectar registro local a `userRepository`; adaptar flujo de Entrenamiento al nuevo modelo (`RoutineDay`, series planificadas `isCompleted`, descanso objetivo 60-300).
