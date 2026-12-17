# Contrato de datos

Este contrato rige la persistencia local de Fase 1 y el futuro intercambio con la API. `api/prisma/schema.prisma` es el modelo de referencia; `mobile/db/schema.sql` refleja sus entidades en SQLite. Ambos deben mantenerse idénticos en entidades, campos y restricciones.

## Entidades

- **User**: perfil local del propietario (`id`, `name`, `email?`, `weightKg?`, `heightCm?`, `updatedAt`). No hay autenticación en Fase 1; el usuario es local.
- **Exercise**: catálogo (`name`, `zone`, `muscle`, `muscleGroup`, `isCustom`, `ownerId?`, `updatedAt`). `muscleGroup` se conserva por compatibilidad y para semilla equivale a `muscle`.
- **Routine**: plantilla de una persona (`id`, `name`, `userId`, `updatedAt`).
- **RoutineDay**: día de entreno dentro de una rutina (`id`, `routineId`, `weekday`, `updatedAt`). `weekday` usa 1=lunes ... 7=domingo. Restricción: `weekday >= 1 AND weekday <= 7` y `UNIQUE(routineId, weekday)`.
- **RoutineExercise**: ejercicio planificado dentro de un día (`id`, `routineDayId`, `exerciseId`, `order`, `targetSets`, `targetReps`, `targetWeightKg`, `updatedAt`). Cuelga de `RoutineDay` (no de `Routine`). No incluye descanso.
- **Workout**: sesión real (`id`, `userId`, `routineDayId?`, `startedAt`, `endedAt?`, `restTargetSecs?`, `updatedAt`). `restTargetSecs` admite solo `NULL` o 60..300.
- **WorkoutExercise**: ejercicio dentro de una sesión (`id`, `workoutId`, `exerciseId`, `order`, `updatedAt`).
- **SetEntry**: serie planificada/registrada (`id`, `workoutExerciseId`, `setNumber`, `reps`, `weightKg`, `restSecs?`, `isCompleted`, `completedAt?`, `updatedAt`). `isCompleted` por defecto `false`; al completar se marca `isCompleted=true` y se guarda `completedAt`.
- **CatalogMeta**: metadatos internos (`key`, `value`), usado para `CATALOG_VERSION`.

## Reglas de IDs y tiempo

- IDs UUID v4 generados en el cliente para todas las entidades.
- Todas las tablas tienen `updatedAt` (incluida `CatalogMeta` por convención de metadato simple; `CatalogMeta` usa clave fija).
- Fechas en ISO 8601 UTC.
- `weightKg` y `targetWeightKg` admiten decimales.

## Restricciones (SQLite y PostgreSQL)

- `RoutineDay.weekday`: 1..7.
- `RoutineDay`: único por (`routineId`, `weekday`).
- `RoutineExercise.order > 0`
- `RoutineExercise.targetSets > 0`
- `RoutineExercise.targetReps > 0`
- `RoutineExercise.targetWeightKg >= 0`
- `Workout.restTargetSecs` NULL o entre 60 y 300.
- `WorkoutExercise.order > 0`
- `SetEntry.setNumber > 0`
- `SetEntry.reps > 0`
- `SetEntry.weightKg >= 0`
- `SetEntry.restSecs` NULL o `>= 0`
- `SetEntry`: único por (`workoutExerciseId`, `setNumber`).

## Catálogo de ejercicios

- Fuente de semilla: `mobile/db/seed/exercises.seed.ts` (`CATALOG_VERSION` + `EXERCISE_SEED`). Solo se usa en la inicialización de SQLite; las pantallas nunca leen este archivo.
- Al iniciar la app, `initializeDatabase` asegura el esquema actual, elimina los 8 ejercicios de ejemplo legacy solo si `isCustom = 0` e inserta los ejercicios faltantes por `id` (`INSERT OR IGNORE`) dentro de una transacción. La operación es idempotente.
- `CatalogMeta.CATALOG_VERSION` guarda la versión de semilla aplicada.
- Contrato de ejercicio:
  - `zone`: zona para filtrar el catálogo (`Brazos`, `Espalda`, `Hombros`, `Pecho`, `Piernas`).
  - `muscle`: músculo principal.
  - `muscleGroup`: compatibilidad; para semilla se guarda igual que `muscle`.

## Repositorios SQLite (única vía de acceso a datos)

- `userRepository`: obtener perfil local y crear/actualizar perfil local.
- `exerciseRepository`: listar ejercicios, filtrar por zona (`listExercisesByZone`), buscar por nombre (`searchExercisesByName`), consultar, crear/editar/borrar personalizados.
- `routineRepository`: listar rutinas, obtener rutina con días y ejercicios, guardar/actualizar rutina completa en UNA transacción, borrar rutina, obtener rutina del día por weekday.
- `workoutRepository`: crear/listar sesiones, cerrar sesión, añadir/listar ejercicios de sesión.
- `setEntryRepository`: crear/listar series, marcar completada, actualizar y borrar.

## Notas de integración

- No hay datos reales: el esquema local se reemplaza al detectar esquema previo incompatible.
- `Workout.routineDayId` referencia el día de rutina origen (opcional).
- El inicio del descanso en curso (estado temporal) debe persistirse en DB cuando se implemente el flujo de Entrenamiento; este contrato ya deja `restTargetSecs` y `SetEntry.restSecs`/`isCompleted`/`completedAt` listos.
- Sincronización futura: servidor debe aceptar UUID cliente; se usará `updatedAt` para cambios incrementales y se requerirá política de conflictos/tombstones en Fase 2.
