# Contrato de datos

Este contrato rige la persistencia local de Fase 1 y el futuro intercambio con la API. `api/prisma/schema.prisma` es el modelo de referencia; `mobile/db/schema.sql` refleja sus entidades en SQLite.

## Entidades

- **User**: identidad del propietario (`id`, `email`).
- **Exercise**: catálogo (`name`, `muscleGroup`); `isCustom` y `ownerId` distinguen los ejercicios creados por una persona. Los ejercicios precargados no tienen propietario.
- **Routine**: plantilla de una persona. **RoutineExercise** relaciona sus ejercicios e incluye orden, series objetivo y descanso sugerido.
- **Workout**: sesión de una persona, con hora de inicio y hora de fin opcional. **WorkoutExercise** conserva los ejercicios y su orden dentro de la sesión.
- **SetEntry**: serie completada con número, repeticiones, peso en kg, descanso real en segundos y hora de finalización.

Todas las entidades tienen un `id` cliente y `updatedAt`. Los IDs del móvil son UUID v4 generados antes de insertar, y las claves de ejercicios precargados son UUID estables. Las fechas se transportan como ISO 8601 UTC. `weightKg` admite decimales. Los descansos y las relaciones opcionales son `null` cuando no están definidos.

## Operaciones locales

Los repositorios SQLite reciben una `SQLiteDatabase` de `expo-sqlite`:

- `exerciseRepository`: listar, consultar, crear personalizado, editar y borrar ejercicios.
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
