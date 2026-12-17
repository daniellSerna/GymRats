# GymRats: especificación de diseño

Fuente: mockup de 6 pantallas (splash, inicio, ejercicio, rutinas, progreso, perfil) y paleta definida por el autor. Este documento es la referencia visual para el agente de **Diseño**. Los textos, nombres y cifras del mockup son **datos de ejemplo**: nunca se escriben a mano en componentes; todo sale de los repositorios.

**Precedencia:** en lo visual manda este documento. En **flujo y comportamiento** (registro, rutinas, entrenamiento, descanso, pestañas, contenido del Inicio) manda `docs/app-flow.md`.

Dirección visual: **moderna, oscura, sobria y cómoda**. Fondo casi negro, superficies grafito redondeadas, un único color de acento (rojo) reservado para lo importante, tipografía amable y legible, y movimiento con propósito. La app se usa entre series, con prisa y a veces con una sola mano: la comodidad manda sobre la espectacularidad.

---

## Principios de diseño (mandan sobre cualquier detalle de este documento)

**Concepto: "moderno, sobrio y cómodo".** Serio y limpio, pero con vida: tipografía relajada, esquinas redondeadas, contenido agrupado y animaciones suaves que confirman lo que el usuario hace. Si algo compite por la atención sin ayudar a registrar una serie, sobra.

1. **Calma visual.** Solo tres niveles tonales (`black`, `graphite`, `steel`). El rojo ocupa poco de la pantalla (referencia: menos del 10 % de lo visible). Si todo destaca, nada destaca.
2. **Una acción principal por pantalla.** Un único botón rojo; lo demás es secundario y discreto.
3. **Jerarquía por tamaño, peso y opacidad, no por color.** Lo importante es más grande o más blanco; lo secundario, más tenue.
4. **Compacto pero respirable.** Sin vacíos grandes: el contenido se agrupa en tarjetas y lo útil se ve sin hacer scroll en las pantallas principales. Espacio de 24 entre secciones, 12 entre tarjetas.
5. **Superficies redondeadas y por capas.** Negro → grafito → acero, con esquinas de 12–16. Sin sombras, sin neón, sin degradados llamativos. La modernidad viene de la forma, la tipografía y el movimiento, no de efectos.
6. **Iconos de línea redondeados.** Trazo uniforme (1.75–2 px), tamaño 24, en `white` o `white` tenue. Solo el icono activo lleva `red`.
7. **Botones de tamaño medio.** Ni enormes ni diminutos (medidas en §1). El ancho completo se reserva para la acción principal.
8. **Legibilidad y comodidad ante todo.**
   - Controles de la sesión en la **mitad inferior**, al alcance del pulgar; una serie se registra con **una sola mano**.
   - Nada importante depende solo del color: "completada" lleva check además del rojo.
   - Texto de cuerpo **≥ 17**, secundario **≥ 15**, mínimo absoluto **13**. Contraste alto en lo que se lee con prisa.
   - Se respeta el tamaño de fuente del sistema, con un tope de 1.3× para no romper el diseño.
9. **Movimiento con propósito.** Cada animación confirma una acción o guía la vista (ver §3). Suave, corta, sin rebotes exagerados y nunca decorativa ni bloqueante.
10. **Tono de los textos.** Cercano y relajado, pero corto y directo, en español neutro. Sin signos de exclamación, sin emojis, sin frases motivacionales.
11. **Fotografía discreta.** En blanco y negro y desaturada. Si lleva texto encima, con un velo oscuro que garantice la lectura.
12. **Ante la duda, menos.** Si dos soluciones sirven, se elige la que tiene menos elementos en pantalla.

---

## 1. Tokens de diseño

Se centralizan en `mobile/components/theme.ts`. **Prohibido escribir colores, tamaños o duraciones sueltos en las pantallas.**

### Colores

| Token | Hex | Uso |
|---|---|---|
| `black` | `#090909` | Fondo de todas las pantallas |
| `graphite` | `#191919` | Superficies: tarjetas, avatar, barra de pestañas, filtros inactivos |
| `steel` | `#343434` | Separadores, bordes, campos editables, pestaña seleccionada del selector, estado presionado de superficies |
| `white` | `#F2F2F2` | Texto principal e iconos |
| `red` | `#DC3545` | Acento: botón principal, pestaña activa, checks, gráfica, interruptor activo |

Reglas de uso:
- **Texto secundario:** `white` al 65 % de opacidad. No se añade un gris nuevo a la paleta.
- **Bordes sutiles:** 1 px de `steel` (al 60 % de opacidad cuando rodean una tarjeta).
- **Rojo solo como acento.** No como fondo de pantalla ni de tarjetas. Máximo un botón rojo principal por pantalla.
- Texto blanco sobre rojo solo en semibold o tamaño grande (el contraste es justo).
- Deshabilitado: el elemento al 40 % de opacidad.

### Tipografía

- **Familia: DM Sans** (moderna, redondeada y relajada), una sola en toda la app. Se carga con `expo-font` y el paquete `@expo-google-fonts/dm-sans` (verificar el nombre al instalar). Pesos a usar: Regular 400, Medium 500, Semibold 600, Bold 700.
- Mientras la fuente carga, se mantiene el splash; no se muestra texto con la fuente del sistema y luego se cambia.
- **Cifras tabulares** (`fontVariant: ['tabular-nums']`) en cronómetro, peso y repeticiones, para que no "bailen". Si DM Sans no las soporta, usar Inter solo para esas cifras.

| Rol | Tamaño | Peso | Interlineado |
|---|---|---|---|
| Título de pantalla ("Rutinas", "Progreso") | 30 | Bold | 36 |
| Título de tarjeta / ejercicio | 24 | Bold | 30 |
| Subtítulo de sección ("Hoy", "Esta semana") | 19 | Semibold | 26 |
| Cuerpo y filas de lista | 17 | Regular / Medium | 24 |
| Texto de botón y de campo | 17 | Semibold / Regular | 24 |
| Cifras de peso y repeticiones en series | 19 | Semibold | 24 |
| Texto secundario | 15 | Regular, 65 % de opacidad | 20 |
| Etiquetas de pestañas y ayudas mínimas | 13 | Medium | 16 |
| Cronómetro de descanso | 44 | Bold, cifras tabulares | 48 |

### Espaciado y forma

- **Margen horizontal de pantalla: 16.** Escala: 4, 8, 12, 16, 20, 24.
- Entre secciones: **24**. Entre tarjetas: **12**. Relleno interno de tarjeta: **16**.
- Filas de lista: alto mínimo **56**, con relleno vertical de 12.
- Radios: botones y campos **12**, tarjetas **16**, panel inferior (esquinas superiores) **20**, chips y avatares **999**.
- Área táctil mínima: **44 × 44** para cualquier elemento interactivo.

### Botones (tamaño medio, nunca exagerado)

| Tipo | Alto | Ancho | Estilo |
|---|---|---|---|
| Principal (`PrimaryButton`) | **48** (máximo 52, solo en la sesión activa) | Completo, dentro del margen de 16 | Fondo `red`, texto `white` semibold 17, radio 12 |
| Secundario | **44** | Según contenido | Sin relleno, borde 1 px `steel`, texto `white` semibold 17, radio 12 |
| De texto / enlace | 44 de área táctil | Según contenido | Solo texto `white` o `red` |
| Icono (atrás, +, ajustes) | 44 × 44 de área táctil | 44 | Icono de 24, sin fondo |

Reglas: máximo un botón principal por pantalla; separación mínima de 12 entre botones; no crecen con el contenido ni se estiran en pantallas grandes.

### Imágenes

Las fotos en blanco y negro del mockup son **ilustrativas**. No se incluyen hasta tener imágenes propias o con licencia. Mientras tanto, un marcador de posición en `graphite` con el icono del ejercicio.

---

## 2. Componentes compartidos (`mobile/components/`)

Todos usan `Pressable` con los estados de §3 y los tokens de §1.

| Componente | Descripción |
|---|---|
| `Screen` | Fondo `black`, margen de 16, respeta zonas seguras |
| `Card` | Fondo `graphite`, radio 16, relleno 16, borde 1 px `steel` al 60 % |
| `PrimaryButton` | Fondo `red`, texto `white` semibold 17, ancho completo, alto 48 (máx. 52), radio 12 |
| `SecondaryButton` | Borde 1 px `steel`, sin relleno, alto 44, ancho según contenido |
| `TabBar` | 5 pestañas (ver §5). Fondo `graphite`, icono 24 + etiqueta 13; activa en `red`, inactiva en `white` al 65 % |
| `Avatar` | Círculo `graphite` con iniciales en `white` |
| `ListGroup` | `Card` que agrupa varias filas con separadores internos de 1 px `steel` (al 60 %). Sustituye a las filas sueltas |
| `ListRow` | Fila dentro de un `ListGroup`: título + subtítulo secundario + chevron, alto mínimo 56 |
| `HeroCard` | Imagen con título, metadatos y botón principal debajo |
| `WeekStrip` | 7 días (L M X J V S D): check `red` si hubo sesión, círculo vacío en `steel` si no |
| `SetRow` | Checkbox + n.º de serie + kg + reps (ver §4.3) |
| `RestTimer` | Icono de cronómetro, etiqueta "Descanso" y cifra grande; comportamiento según `docs/app-flow.md` |
| `SegmentedControl` | Opciones en fila; la seleccionada con fondo `steel`, forma de píldora y un indicador que se desliza |
| `LineChart` | Línea y puntos `red`, cuadrícula en `steel`, ejes en texto secundario |
| `SettingsRow` | Icono + etiqueta + valor o interruptor; chevron si navega |
| `BottomSheet` | Panel inferior con esquinas superiores de 20, fondo `graphite`, asa y fondo atenuado detrás |

---

## 3. Movimiento y estados

### Estados de interacción

En móvil **no existe el "hover"** (no hay cursor). Su equivalente táctil es el estado **presionado**, y se aplica a todo elemento interactivo. Si algún día la app se ve en web o con ratón, el hover reutiliza el estilo de presionado, sin la escala.

| Estado | Apariencia |
|---|---|
| Reposo | El estilo normal del componente |
| Presionado (y hover en web) | Escala 0.97 en 100 ms. Superficies: el fondo sube un nivel (`graphite` → `steel`). Botón rojo: opacidad 88 % |
| Enfocado (teclado, campos) | Borde de 1.5 px `red` |
| Seleccionado | Fondo `red` con texto `white` (días, interruptores) o fondo `steel` (selector segmentado) |
| Deshabilitado | 40 % de opacidad, sin respuesta al toque |

Además, vibración corta (háptico ligero) al marcar series, iniciar el descanso y confirmar acciones importantes.

### Animaciones

Se implementan con **`react-native-reanimated`** (corre en el hilo de interfaz, sin trabarse). Duraciones y curvas son tokens en `theme.ts`.

| Dónde | Animación | Duración |
|---|---|---|
| Todo elemento tocable | Escala y cambio de fondo al presionar | 100–120 ms |
| Cambio de pantalla | Deslizamiento horizontal nativo (apilado) o desvanecimiento (entre pestañas) | 200–250 ms |
| Barra de pestañas | El icono activo escala 1 → 1.08 y pasa a rojo | 180 ms |
| Marcar una serie | El check aparece con un pequeño "pop" (1 → 1.15 → 1), la fila cambia de fondo con fade y hay vibración | 220 ms |
| Cronómetro | Sin saltos (cifras tabulares). Al llegar al objetivo, un pulso suave de rojo (2 veces) y vibración | 600 ms |
| Panel inferior | Entrada suave con resorte amortiguado, fondo atenuado con fade | 250–300 ms |
| Listas al entrar a la pantalla | Aparición escalonada (desvanecer + subir 8 px), máximo 8 elementos, 30 ms entre uno y otro; solo la primera vez | 200 ms c/u |
| Reordenar con arrastre | El elemento se eleva (escala 1.02) y los demás se desplazan con animación | 150 ms |
| Botones de día (L–D) | El relleno rojo entra con transición | 150 ms |
| Selector segmentado e interruptores | El indicador se desliza | 180 ms |
| Gráfica de progreso | La línea se dibuja de izquierda a derecha al abrir, una sola vez | 600 ms |
| Splash | Desvanecimiento del logo | 400 ms |

Reglas:
- Curva de salida suave (ease-out). Resortes con amortiguación alta: nada de rebotes exagerados.
- **Ninguna animación bloquea la interacción** ni retrasa guardar una serie.
- No animar mientras el usuario escribe en un campo numérico.
- Respetar el ajuste del sistema **"reducir movimiento"**: en ese caso, se reemplazan por desvanecimientos simples o cambios instantáneos (`useReducedMotion` de Reanimated).
- Si una animación baja de 60 fps en un dispositivo modesto, se simplifica o se quita.

---

## 4. Pantallas

### 4.1 Splash
- Fondo `black`. Logo (rata musculosa con mancuerna) centrado, y bajo él el texto **GymRats** en blanco con el punto final en `red`.
- Solo se muestra mientras se inicializa SQLite, se carga la fuente y se leen los datos.

### 4.2 Inicio (pestaña Inicio)
De arriba abajo, en tarjetas:
1. Saludo "Hola, {nombre}" y `Avatar` con iniciales a la derecha.
2. **Hoy:** `HeroCard` con la rutina del día ("{n} ejercicios") y `PrimaryButton` "Empezar rutina". Si ya la hizo, muestra "Hecha" y debajo la próxima; si hoy no toca, "Hoy descansas" y la próxima.
3. **Esta semana:** `WeekStrip` calculado a partir de las fechas de las sesiones.
4. **Mis rutinas:** acceso rápido a las rutinas que tiene.
5. **Historial:** `ListGroup` con las sesiones recientes ("Pull Day", "Ayer · 60 min"); al tocar una se abre su detalle.

Estados: sin rutinas → la tarjeta "Hoy" invita a crear la primera. Sin sesiones → el historial se oculta.

### 4.3 Ejercicio / sesión activa (la pantalla más importante)
Sin barra de pestañas. Flecha atrás a la izquierda, título (nombre del ejercicio) y subtítulo (grupo muscular) centrados.

De arriba abajo:
1. Imagen del ejercicio (opcional; marcador de posición si no hay).
2. **Tabla de series** dentro de una `Card`. Encabezados: Serie, kg, Reps (texto secundario). Una `SetRow` por serie planificada, siempre visibles el peso y las series:
   - **Completada:** checkbox relleno en `red` con check blanco.
   - **Pendiente:** checkbox vacío con borde `steel`.
   - **Serie actual:** kg y reps como campos editables con fondo `steel`.
3. **Descanso:** `RestTimer` con la cifra en `mm:ss`.
4. `PrimaryButton` **"Terminar serie"** fijo en la parte inferior.

Comportamiento (el detalle completo está en `docs/app-flow.md`):
- Peso y reps vienen **precargados** (última sesión de ese ejercicio, o los valores de la rutina si no hay historial).
- Al terminar una serie se guarda al instante y aparecen dos opciones: **Iniciar descanso** u **Omitir**. El descanso nunca bloquea el avance.
- Si inicia el descanso: cronómetro desde **00:00** contando hacia arriba, con una flecha para elegir el objetivo (1 a 5 min como máximo); al llegar al objetivo, vibración y aviso, y sigue contando.
- Meta: registrar una serie en **menos de 5 segundos** y con una sola mano. Editar kg o reps abre el teclado numérico sin pasos intermedios.
- Mantener la pantalla encendida durante la sesión.

Estados: sesión reanudada (se restauran series, marcas y descanso desde la base de datos).

### 4.4 Rutinas (pestaña Rutinas)
- Título "Rutinas" y botón **+** a la derecha para crear una.
- `ListGroup` de rutinas: nombre y, debajo, los grupos musculares que trabaja, **derivados** de sus ejercicios.
- Tocar una rutina abre su detalle y desde ahí se puede editar.
- Estado vacío: texto breve y botón para crear la primera rutina.

### 4.5 Progreso (pestaña Progreso)
- `SegmentedControl` con **Peso**, **Volumen** y **Récords**.
- Encabezado del ejercicio elegido y su valor actual a la derecha.
- `LineChart` con la evolución en el tiempo, dentro de una `Card`.
- Sección **Récords personales:** `ListGroup` con ejercicio y marca máxima.
- "Peso" aquí significa la **carga levantada**, no el peso corporal. Confirmar con el autor antes de construirlo.

### 4.6 Perfil (pestaña Perfil)
- Título "Perfil" y engranaje a la derecha.
- `Avatar` grande, nombre y subtítulo.
- **Mi información:** nombre, peso y altura (perfil local, sin cuenta).
- **Ajustes:** notificaciones (interruptor `red`) y tema (Oscuro, navega).

---

## 5. Navegación

- Cinco pestañas inferiores: **Inicio, Rutinas, Entrenamiento, Progreso, Perfil.**
- La sesión activa y el detalle de rutina se apilan encima de las pestañas, sin barra inferior.
- Expo Router: las rutas existentes (`mobile/app/`) se reorganizan con un grupo de pestañas; no se rehace la lógica de datos.

---

## 6. Lo que el mockup no cubre (pendiente de diseñar)

El agente sigue el mismo sistema visual y **documenta sus decisiones en `docs/handoff.md`**:
- **Editor de rutina:** días, ejercicios por día con filtro por grupo muscular, ordenar (arrastrar), series, repeticiones y peso por ejercicio. El descanso no va aquí.
- **Cómo pasar de un ejercicio al siguiente** dentro de una sesión.
- **Añadir o quitar series** y añadir ejercicios a una sesión en curso.
- **Terminar sesión** (resumen y confirmación).
- **Detalle de una sesión pasada.**
- Estados vacíos, de carga y de error.

---

## 7. Relación con el modelo de datos

- **Series planificadas:** existen desde que empieza la sesión y se marcan como completadas (`isCompleted`, `completedAt`).
- **Inicio:** "Esta semana" y el historial se calculan desde `Workout.startedAt`, sin tablas nuevas.
- **Perfil:** nombre, peso y altura en el usuario local.
- **Progreso:** récords, volumen y evolución de carga se derivan de `SetEntry`.

---

## 8. Reglas para el agente de Diseño

- Leer primero los **Principios de diseño**: si una decisión los contradice, gana el principio.
- Usar siempre los tokens de `theme.ts` (colores, tipografía, espaciado, duraciones); nada suelto en pantallas.
- Respetar las medidas de botones y de texto del §1; no inventar tamaños nuevos.
- Todo elemento tocable usa los estados del §3, y toda animación respeta "reducir movimiento".
- Las pantallas leen y escriben **solo a través de los repositorios**; nada de datos escritos a mano en componentes.
- Todo funciona sin internet.
- Textos de interfaz en **español**, nombres de código en inglés.
- Si una pantalla no está en este documento, replicar los patrones existentes (`Card`, `ListGroup`, `PrimaryButton`, `SegmentedControl`) en lugar de inventar componentes nuevos.
- Verificar con `tsc` y, cuando sea posible, abrir la app en un emulador o dispositivo y reportar lo que realmente se vio.
