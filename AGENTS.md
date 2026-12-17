# GymRats

App móvil personal para registrar entrenamientos en el gimnasio: ejercicios, series, repeticiones, peso, descansos y progreso. Nace de un problema real del autor (se descuidó apuntando todo) y puede abrirse a otras personas más adelante.

## Estado actual

- **Fase 0 (scaffolding) completada:** existen `mobile/` (Expo Router) y `api/` (NestJS) con TypeScript estricto y `typecheck` en 0 errores en ambos.
- **Meta en curso:** Entrenamiento y Rutinas funcionando de punta a punta en el móvil, sin internet.
- Las tareas concretas las asigna el autor, una zona a la vez. Sin tarea explícita, un agente no actúa.
- Ante la duda, un agente pregunta o propone antes de construir.

## Documentos de referencia

- `docs/design-spec.md`: especificación visual (principios, tokens, componentes y pantallas). El agente de **Diseño** la lee completa **antes** de tocar cualquier pantalla. Si una decisión contradice sus principios, gana el principio.
- `docs/app-flow.md`: flujo de la aplicación (registro, rutinas, entrenamiento, Inicio). En flujo y comportamiento prevalece sobre `design-spec.md`; el spec manda en lo visual.
- `docs/data-contract.md`: contrato de datos entre Prisma y SQLite.
- `docs/handoff.md`: estado, pendientes y decisiones entre zonas.
- `docs/test-plan.md`: plan de pruebas.

## Principios de producto (mandan sobre cualquier decisión técnica)

1. **Registrar una serie en menos de 5 segundos.** Peso y reps vienen precargados con lo de la última sesión; el usuario solo ajusta y confirma.
2. **Funciona sin internet.** Los gimnasios suelen tener mala señal. La app guarda en local primero y sincroniza después.
3. **El descanso se mide solo.** Al confirmar una serie arranca el temporizador; el tiempo real de descanso se guarda con la serie.
4. **El progreso se ve.** Historial por ejercicio, récords personales (PR) y gráficas de peso, volumen y 1RM estimado.
5. **Pocas pantallas, pocos toques.** Si algo requiere más de 2 toques durante una sesión, se rediseña.

## Stack

- **Móvil:** React Native + Expo, TypeScript estricto. Almacenamiento local con `expo-sqlite`.
- **Backend:** NestJS + TypeScript.
- **Base de datos:** PostgreSQL con Prisma. Despliegue en Neon (DB) y Render (API).
- Lenguajes: TypeScript (preferido) y JavaScript solo si es inevitable.

## Alcance por fases

**Fase 1 (local-first: SQLite en el teléfono, sin backend), por pilares y en este orden:**
1. **Entrenamiento** (meta actual): iniciar sesión desde una rutina o vacía, registrar peso, series y repeticiones, marcar series completadas, temporizador de descanso, consultar el último entrenamiento.
2. **Rutinas** (meta actual): crear rutinas personalizadas, ordenar ejercicios, series, repeticiones y peso objetivo por ejercicio, filtro por grupo muscular. El descanso no se configura aquí.
3. **Progreso** (siguiente): historial por ejercicio, récords personales, evolución de cargas, volumen y gráficas.
4. **Seguimiento físico** (después): peso corporal, medidas y evolución.

**Fase 2:** cuentas, API en NestJS y sincronización con PostgreSQL.
**Fase 3:** compartir rutinas y funciones sociales.

## Estructura del repositorio

```
gymrats/
├── AGENTS.md
├── mobile/          # App Expo
│   ├── app/         # Pantallas y navegación
│   ├── components/
│   ├── db/          # Esquema SQLite local y repositorios
│   └── lib/
├── api/             # NestJS
│   ├── src/
│   └── prisma/      # schema.prisma y migraciones
└── docs/            # Decisiones y contratos entre agentes
```

## Modelo de datos (fuente de verdad: Prisma; el SQLite local lo refleja)

```prisma
model User {
  id       String    @id @default(cuid())
  email    String    @unique
  workouts Workout[]
  routines Routine[]
}

model Exercise {
  id          String  @id @default(cuid())
  name        String
  muscleGroup String
  isCustom    Boolean @default(false)
  ownerId     String?
}

model Routine {
  id        String            @id @default(cuid())
  name      String
  userId    String
  user      User              @relation(fields: [userId], references: [id])
  exercises RoutineExercise[]
}

model RoutineExercise {
  id         String  @id @default(cuid())
  routineId  String
  routine    Routine @relation(fields: [routineId], references: [id])
  exerciseId String
  order      Int
  targetSets Int?
  restSecs   Int?
}

model Workout {
  id        String            @id @default(cuid())
  userId    String
  user      User              @relation(fields: [userId], references: [id])
  startedAt DateTime
  endedAt   DateTime?
  entries   WorkoutExercise[]
}

model WorkoutExercise {
  id         String     @id @default(cuid())
  workoutId  String
  workout    Workout    @relation(fields: [workoutId], references: [id])
  exerciseId String
  order      Int
  sets       SetEntry[]
}

model SetEntry {
  id                String          @id @default(cuid())
  workoutExerciseId String
  workoutExercise   WorkoutExercise @relation(fields: [workoutExerciseId], references: [id])
  setNumber         Int
  reps              Int
  weightKg          Float
  restSecs          Int?
  completedAt       DateTime
}
```

**Decisiones de contrato vigentes** (prevalecen sobre el bloque anterior si hay diferencias; detalle en `docs/data-contract.md`):

- IDs **UUID v4** generados en el cliente, en todas las tablas (sin `cuid()`). Todas las tablas llevan `updatedAt`.
- **Series planificadas:** al iniciar una sesión se crean sus `SetEntry` con peso y reps precargados de la última sesión de ese ejercicio (o de la rutina si no hay historial). `SetEntry` tiene `isCompleted` (por defecto `false`) y `completedAt` es opcional. Marcar una serie = `isCompleted = true` + `completedAt`.
- **Descanso:** se maneja en Entrenamiento, no en la rutina (`RoutineExercise` no lleva descanso). Tras cada serie el usuario inicia el temporizador u lo omite. `restSecs` es opcional (nulo si se omite) y guarda el descanso real; el inicio del descanso en curso se persiste en la base de datos para sobrevivir al cierre de la app. La sesión guarda el descanso objetivo elegido (1 a 5 min). Detalle en `docs/app-flow.md`.
- Restricciones `CHECK` iguales en PostgreSQL y SQLite: `setNumber > 0`, `reps > 0`, `weightKg >= 0`, `restSecs >= 0`, `targetSets > 0`.
- Iniciar una sesión y guardar una rutina se hacen dentro de una transacción.

## Roles de los agentes y límites

Cada agente trabaja **solo dentro de su zona**. Si necesita un cambio fuera de ella, lo pide en `docs/handoff.md` en lugar de editar.

| Agente | Zona | Responsabilidad |
|---|---|---|
| **DB** | `api/prisma/`, `mobile/db/` | Esquema Prisma, migraciones, esquema SQLite local y repositorios de acceso a datos. Dueño del modelo de datos. |
| **Back** | `api/src/` | API NestJS: módulos, DTOs con validación, autenticación y endpoints de sincronización. |
| **Diseño** | `mobile/app/`, `mobile/components/` | Pantallas, navegación, componentes, tema visual y UX de la sesión activa. |
| **Testing** | `**/*.test.ts`, `**/__tests__/`, `docs/test-plan.md` | Pruebas unitarias, de integración y de flujos críticos. No cambia código de producción: reporta fallos. |

Orden de dependencia: **DB define el contrato → Back y Diseño construyen sobre él → Testing valida.**

### Orquestación

- **Activación:** un agente solo actúa cuando el autor le asigna una tarea explícita. Sin tarea, no hace nada.
- **Una zona a la vez:** el autor decide qué área se trabaja en cada momento (front, back o DB). Las demás esperan.
- **Contratos primero:** cualquier cambio que afecte a otra zona (modelo de datos, endpoints, tipos compartidos) se documenta en `docs/` antes de implementarse.
- **Propuesta antes de código:** en tareas nuevas, el agente resume brevemente su plan y espera confirmación si el alcance no está claro.
- **Reporte al terminar:** qué hizo, qué archivos tocó y qué queda pendiente.
- **Testing** acompaña a cada zona cuando esta termina, nunca antes.

## Convenciones de código

- TypeScript con `strict: true`. Sin `any` salvo justificación en comentario.
- Nombres de código en inglés; textos de interfaz en español.
- Componentes funcionales con hooks. Lógica fuera de los componentes cuando sea reutilizable.
- DTOs validados en el backend; nunca confiar en datos del cliente.
- Commits pequeños y descriptivos (`feat:`, `fix:`, `test:`, `chore:`).
- Un cambio de esquema siempre incluye su migración.

## Seguridad

- Nunca escribir secretos, claves ni `DATABASE_URL` reales en el código ni en commits. Usar variables de entorno y un `.env.example`.
- No exponer datos de un usuario a otro: todo endpoint filtra por el usuario autenticado.

## Definición de terminado

Una tarea está lista cuando: compila sin errores de TypeScript, tiene pruebas para su lógica principal, respeta los principios de producto y se documenta en `docs/` si cambia un contrato entre zonas.

## Comandos

Los scripts viven en `mobile/package.json` y `api/package.json` (existe `typecheck` en ambos). Los agentes **no deben inventar comandos**: los verifican en el `package.json` correspondiente antes de usarlos.
