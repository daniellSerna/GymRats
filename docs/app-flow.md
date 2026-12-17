# GymRats: flujo de la aplicación

Describe cómo funciona la app de principio a fin, tal como la concibe el autor. **En lo que se refiere a flujo y comportamiento** (registro, rutinas, entrenamiento, temporizador, pestañas, contenido del Inicio) **este documento prevalece sobre `docs/design-spec.md`**. El spec sigue mandando en lo visual (principios, tokens, componentes). Donde haya diferencia, está listada en §9.

---

## 1. Recorrido del usuario

1. **Registro** (primera vez).
2. **Crear su rutina:** elegir los días que entrena y los ejercicios de cada día.
3. **Entrenar en el gimnasio:** apartado Entrenamiento.
4. **Ver avances:** apartado Progreso, alimentado por lo que se guardó al entrenar.
5. **Inicio:** resumen diario (qué toca hoy, qué sigue, historial).

---

## 2. Navegación

Cinco pestañas inferiores: **Inicio, Rutinas, Entrenamiento, Progreso, Perfil.**

- "Entrenamiento" sustituye al antiguo "Historial". El historial de sesiones pasa a vivir en **Inicio**.
- Con cinco pestañas se mantiene la barra limpia: icono de 22–24 y etiqueta corta, sin saturar (principios de `design-spec.md`).

---

## 3. Registro

- Se muestra la primera vez, antes de cualquier otra pantalla. Al terminar lleva directamente a **crear la rutina** (§4).
- **Decidido:** el registro es un **perfil local** guardado en el teléfono. No hay cuentas, correo ni contraseña: la app es de uso personal y de algunos amigos.
- Datos: **nombre, peso y altura**. Se pueden editar después desde Perfil.
- Las cuentas reales quedan para una fase futura, solo si la app se publica.

---

## 4. Rutinas (creación)

Dos secciones, en este orden:

1. **Días de entreno:** 7 botones **L M X J V S D**, selección múltiple (mínimo 1, máximo 7).
2. **Ejercicios por día:** al elegir un día se muestra su propia lista. Se añaden desde el catálogo (con filtro por grupo muscular), se quitan y se ordenan. Cada ejercicio lleva sus valores objetivo: **series**, **repeticiones** y **peso**. El descanso **no** se configura en la rutina: se maneja en Entrenamiento (§5).

Después del registro funciona como asistente guiado; más adelante se puede editar desde la pestaña Rutinas.

---

## 5. Entrenamiento (el usuario ya está en el gimnasio)

El apartado se usa **al empezar la rutina del día**. Flujo:

1. Al entrar a Entrenamiento (sin sesión en curso) el usuario **escoge qué entrenar, en este mismo apartado**. Por defecto aparece la rutina del día de hoy; puede elegir otro día de su rutina. Se muestra la lista de ejercicios en orden (por ejemplo, empieza con Press de banca).
2. Antes de empezar, elige el **descanso objetivo de la sesión**: de **1 a 5 minutos como máximo**.
3. Pulsa **Iniciar** y comienza el entrenamiento.
4. Se muestra el ejercicio actual. **Obligatorio en pantalla:**
   - nombre del ejercicio,
   - las **series planificadas**, cada una con su **peso** (y reps),
   - el estado de cada serie (pendiente, actual, completada).
5. Al terminar una serie, el usuario lo **indica** (botón de terminar serie). Se guarda de inmediato.
6. Tras cada serie aparecen dos opciones: **Iniciar descanso** u **Omitir**.
   - **Omitir:** no se inicia ningún reloj y el usuario sigue; esa serie queda sin descanso registrado.
   - **Iniciar descanso:** aparece el reloj, que arranca en **00:00** y cuenta hacia arriba. Junto a él hay una **flecha** para cambiar el descanso objetivo en ese momento (1 a 5 minutos como máximo). Al llegar al objetivo: vibración y aviso; el reloj sigue contando.
7. Cuando el usuario pasa a la siguiente serie, el reloj se detiene y se guarda el descanso real. Al completar todas las series del ejercicio se pasa al siguiente.
8. Al terminar el último ejercicio: **Terminar entrenamiento**, con un resumen breve.

Reglas:
- Debe poder usarse con una mano y **sin internet**.
- Si la app se cierra a mitad de entreno, se **reanuda** exactamente donde estaba (series hechas, ejercicio actual, descanso en curso).
- El descanso es siempre **opcional** y nunca bloquea el avance.

---

## 6. Qué se guarda (alimenta Progreso)

Todo se guarda **en base de datos local** a medida que ocurre:

- **Por serie:** ejercicio, número de serie, peso, repeticiones, hora de finalización y **descanso real** en segundos (solo si usó el temporizador; vacío si lo omitió).
- **Por sesión:** fecha, hora de inicio y fin, el día de la rutina de la que nació y el descanso objetivo elegido.

El apartado **Progreso** (evolución de cargas, récords, volumen, historial por ejercicio) se calcula a partir de estos datos; no necesita tablas propias.

---

## 7. Inicio

De arriba abajo:

1. **Saludo** con el nombre.
2. **Hoy:** la rutina que toca según el día de la semana, con botón para empezar (abre Entrenamiento).
   - Si **ya la hizo hoy**: muestra el estado "Hecha" y, debajo, **la próxima** (el siguiente día con rutina).
   - Si hoy **no toca** entrenar: muestra "Hoy descansas" y la próxima.
3. **Mis rutinas:** acceso rápido a las rutinas que tiene.
4. **Esta semana:** los 7 días con check en los que ya entrenó.
5. **Historial:** lista de sesiones recientes; al tocar una se abre su detalle.

---

## 8. Impacto en el modelo de datos (propuesta para el agente de DB)

- **Rutina → Día → Ejercicios:** nueva entidad `RoutineDay` (día de la semana 1–7), con los ejercicios colgando de ella.
- **Objetivos por ejercicio:** series, peso y repeticiones objetivo. `RoutineExercise` **deja de llevar descanso**.
- **Descanso:** `restSecs` en `SetEntry` pasa a ser opcional (nulo si se omite). La sesión guarda el descanso objetivo elegido. El inicio del descanso en curso debe persistirse en la base de datos para que sobreviva al cierre de la app; el agente de DB propone cómo.
- **Series planificadas:** al iniciar la sesión se crean a partir de esos objetivos (con `isCompleted`).
- **Sesión:** referencia opcional al `RoutineDay` de origen.
- **"Hecha hoy":** se deduce de una sesión terminada en la fecha local actual.
- **Perfil local:** nombre, peso y altura en el usuario local. Sin correo ni contraseña: el campo `email` actual (obligatorio y único) debe volverse opcional o eliminarse; el agente de DB propone cómo.

Cualquier cambio se documenta en `docs/data-contract.md` y espera confirmación del autor antes de migrar.

---

## 9. Diferencias respecto a `design-spec.md`

| Tema | `design-spec.md` | Este documento (prevalece) |
|---|---|---|
| Pestañas | 4: Inicio, Rutinas, Progreso, Perfil | 5: se añade **Entrenamiento** |
| Temporizador | Cuenta atrás desde el descanso configurado en la rutina | **Cronómetro desde 00:00**, que se **inicia u omite tras cada serie**; el descanso objetivo (1 a 5 min) se elige al empezar el entreno |
| Editor de rutina | Series y descanso por ejercicio | Series, repeticiones y peso; **el descanso no va aquí** |
| Inicio del entreno | Solo desde "Empezar rutina" | También se elige qué entrenar dentro de la pestaña Entrenamiento |
| Inicio | Hoy, Esta semana, Actividad reciente | Añade la rutina siguiente si ya entrenó hoy, "Mis rutinas" e historial |
| Registro | No contemplado | Primera pantalla de la app, como perfil local |
| Perfil | Muestra peso, altura y edad | Solo nombre, peso y altura (sin edad) |

Todo lo visual (colores, tipografía, botones, componentes) se mantiene como está en el spec.

---

## 10. Decisiones abiertas

1. **Resuelto:** registro como perfil local (nombre, peso y altura), sin cuentas ni backend por ahora.
2. **Selector de descanso:** ¿en pasos de 30 s entre 0:30 y 5:00, o solo minutos enteros del 1 al 5?
3. **Repeticiones:** ¿se planifican por serie en la rutina, o solo series y peso y las reps se registran al entrenar?
4. **Entrenar un día distinto al planificado:** ¿se permite elegir cualquier día de la rutina?

Mientras no estén decididas, el agente **no las resuelve por su cuenta**: propone una opción en `docs/handoff.md` y espera confirmación.
