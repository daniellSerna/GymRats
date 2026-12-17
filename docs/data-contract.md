# Contrato de datos

Este contrato rige la persistencia local de Fase 1 y el futuro intercambio con la API. `api/prisma/schema.prisma` es el modelo de referencia; `mobile/db/schema.sql` refleja sus entidades en SQLite.

## Entidades

- **User**: identidad del propietario (`id`, `email`).
- **Exercise**: catálogo (`name`, `zone`, `muscle`, `muscleGroup`); `isCustom` y `ownerId` distinguen los ejercicios creados por una persona. Los ejercicios precargados no tienen propietario.
- **Routine**: plantilla de una persona. **RoutineExercise** relaciona sus ejercicios e incluye orden, series objetivo y descanso sugerido.
- **Workout**: sesión de una persona, con hora de inicio y hora de fin opcional. **WorkoutExercise** conserva los ejercicios y su orden dentro de la sesión.
- **SetEntry**: serie completada con número, repeticiones, peso en kg, descanso real en segundos y hora de finalización.
- **CatalogMeta**: metadatos del catálogo local (`key`, `value`). Se usa para registrar `CATALOG_VERSION` de la semilla aplicada.

Todas las entidades tienen un `id` cliente y `updatedAt` (excepto `CatalogMeta`, que es metadato interno). Los IDs del móvil son UUID v4 generados antes de insertar para entidades de usuario/sesión/rutina. Los ejercicios precargados usan IDs estables definidos por `mobile/db/seed/exercises.seed.ts` (no se modifican nunca). Las fechas se transportan como ISO 8601 UTC. `weightKg` admite decimales. Los descansos y las relaciones opcionales son `null` cuando no están definidos.

## Catálogo de ejercicios

- Fuente de semilla: `mobile/db/seed/exercises.seed.ts` (`CATALOG_VERSION` + `EXERCISE_SEED`). Solo se usa en la inicialización de SQLite; las pantallas nunca leen este archivo.
- Al iniciar la app, `initializeDatabase` asegura columnas de catálogo (`zone`, `muscle`), elimina los 8 ejercicios de ejemplo anteriores (IDs legacy, solo si `isCustom = 0`) e inserta los ejercicios faltantes por `id` (`INSERT OR IGNORE`) dentro de una transacción. La operación es idempotente.
- `CatalogMeta.CATALOG_VERSION` guarda la versión de semilla aplicada.
- Contrato de ejercicio:
  - `zone`: zona para filtrar el catálogo (`Brazos`, `Espalda`, `Hombros`, `Pecho`, `Piernas`).
  - `muscle`: músculo principal (subtítulo/agrupación).
  - `muscleGroup`: campo de compatibilidad con el contrato previo; para ejercicios de semilla se guarda con el mismo valor que `muscle`.

## Operaciones locales

Los repositorios SQLite reciben una `SQLiteDatabase` de `expo-sqlite`:

- `exerciseRepository`: listar ejercicios, filtrar por zona (`listExercisesByZone`), buscar por nombre (`searchExercisesByName`), consultar, crear personalizado, editar y borrar ejercicios.
- `routineRepository`: crear/listar plantillas, añadir/listar ejercicios y borrar plantillas.
- `workoutRepository`: crear/listar sesiones, cerrarlas y añadir/listar ejercicios de sesión.
- `setEntryRepository`: crear/listar, editar y borrar series.

Las operaciones que requieren propietario reciben `userId`; la creación/gestión de usuarios e inicio de sesión queda fuera de esta entrega. SQLite aplica claves foráneas; los borrados de rutinas/sesiones eliminan sus hijos, pero un ejercicio usado en historial no se puede borrar (`RESTRICT`).

## Sincronización futura

1. Cada alta local conserva su UUID al enviarse a la API; el servidor debe aceptar esos IDs en vez de generar otros distintos.
2. Sincronizar por entidad usando `updatedAt` UTC y cambios incrementales. Las eliminaciones deberán representarse con tombstones (`deletedAt`) antes de habilitar sincronización bidireccional; el esquema inicial no las modela.
3. En conflicto, `updatedAt` permite detectar versiones divergentes, pero no define por sí solo la resolución. Back debe establecer una política y validar que cada `userId` coincide con la identidad autenticada.
4. `SetEntry` es la unidad del registro rápido; guardar `restSecs` junto a `completedAt` permite conservar el descanso medido localmente.
5. El cliente funciona sin red: las escrituras locales no dependen de la API. La cola de cambios, autenticación, cursor de sincronización, tombstones y resolución de conflictos son trabajo de Fase 2.
