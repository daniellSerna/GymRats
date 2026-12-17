# GymRats: especificación de diseño

Fuente: mockup de 6 pantallas (splash, inicio, ejercicio, rutinas, progreso, perfil) y paleta definida por el autor. Este documento es la referencia visual para el agente de **Diseño**. Los textos, nombres y cifras del mockup son **datos de ejemplo**: nunca se escriben a mano en componentes; todo sale de los repositorios.

Dirección visual: **oscura, seria, limpia y cómoda**. Fondo casi negro, superficies grafito, un único color de acento (rojo) reservado para lo importante: la acción principal, el estado activo y el progreso. La app se usa entre series, con prisa, a veces con una sola mano; por eso manda la comodidad sobre la espectacularidad.

---

## Principios de diseño (mandan sobre cualquier detalle de este documento)

**Concepto: "sobrio y funcional".** Una app que se siente como una herramienta de precisión: calmada, ordenada y sin ruido. Si algo compite por la atención sin ayudar a registrar una serie, sobra.

1. **Calma visual.** Solo tres niveles tonales (`black`, `graphite`, `steel`). El rojo ocupa muy poco de la pantalla (referencia: menos del 10 % de lo visible). Si todo destaca, nada destaca.
2. **Una acción principal por pantalla.** Un único botón rojo; lo demás es secundario y discreto.
3. **Jerarquía por tamaño, peso y opacidad, no por color.** Lo importante es más grande o más blanco; lo secundario, más tenue.
4. **Aire, pero sin desperdicio.** Espacios generosos entre grupos, compactos dentro de ellos. Listas con separadores finos en lugar de tarjetas por fila.
5. **Plano y sin adornos.** Sin sombras, sin degradados, sin brillos ni efectos neón, sin bordes gruesos. Los límites se marcan con una línea de 1 px en `steel` o con cambio de tono.
6. **Iconos de línea.** Trazo uniforme (1.5–2 px), tamaño 22–24, en `white` o `white` tenue. Solo el icono activo lleva `red`.
7. **Botones de tamaño medio.** Ni enormes ni diminutos (medidas exactas en §1). El ancho completo se reserva para la acción principal; el resto de botones miden lo que su contenido.
8. **Comodidad ante todo.**
   - Los controles que se tocan durante la sesión viven en la **mitad inferior** de la pantalla, al alcance del pulgar.
   - Se puede registrar una serie con **una sola mano**.
   - Nada importante depende solo del color: el estado "completada" lleva check además del rojo.
   - Texto de cuerpo ≥ 16, secundario ≥ 13. Contraste alto en todo lo que se lee con prisa.
9. **Movimiento mínimo.** Transiciones de 150–200 ms con suavizado de salida. Sin animaciones decorativas. El feedback es una vibración corta y un cambio de estado claro, no un espectáculo.
10. **Tono de los textos.** Corto, directo y en español neutro. Sin signos de exclamación, sin emojis, sin frases motivacionales.
11. **Fotografía discreta.** En blanco y negro y desaturada. Si lleva texto encima, con un velo oscuro que garantice la lectura.
12. **Ante la duda, menos.** Si dos soluciones sirven, se elige la que tiene menos elementos en pantalla.

---

## 1. Tokens de diseño

Se centralizan en `mobile/components/theme.ts`. **Prohibido escribir colores o tamaños sueltos en las pantallas.**

### Colores

| Token | Hex | Uso |
|---|---|---|
| `black` | `#090909` | Fondo de todas las pantallas |
| `graphite` | `#191919` | Superficies: tarjetas, avatar, barra de pestañas, filtros inactivos |
| `steel` | `#343434` | Separadores, bordes, campos editables, pestaña seleccionada del selector |
| `white` | `#F2F2F2` | Texto principal e iconos |
| `red` | `#DC3545` | Acento: botón principal, pestaña activa, checks, gráfica, interruptor activo |

Reglas de uso:
- **Texto secundario** (subtítulos, "6 ejercicios · 60 min", etiquetas de columnas): `white` al 60–65 % de opacidad. No se añade un gris nuevo a la paleta.
- **Rojo solo como acento.** No usarlo como fondo de pantalla ni de tarjetas. Máximo un botón rojo principal por pantalla.
- Texto blanco sobre rojo solo en negrita o tamaño grande (el contraste es justo).
- Estados deshabilitados: el elemento al 40 % de opacidad.

### Tipografía

- Sans-serif geométrica o la del sistema; una sola familia en toda la app.
- Valores aproximados leídos del mockup (ajustar al implementar):

| Rol | Tamaño | Peso |
|---|---|---|
| Título de pantalla ("Rutinas", "Progreso") | 26–28 | Bold |
| Título de tarjeta / ejercicio | 22–24 | Bold |
| Subtítulo de sección ("Hoy", "Esta semana") | 17–18 | Semibold |
| Cuerpo y filas de lista | 16 | Regular / Medium |
| Etiquetas secundarias | 13–14 | Regular, 60–65 % de opacidad |
| Cronómetro de descanso | 36–40 | Bold, cifras tabulares |

### Espaciado y forma

- Margen horizontal de pantalla: **20**. Escala de espaciado: 4, 8, 12, 16, 20, 24, 32.
- Radios: botones y campos **8–10**, tarjetas con imagen **12–16**, avatares y chips circulares **999**.
- Separadores de lista: línea de 1 px en `steel`, sin tarjetas por fila.
- Área táctil mínima: **44 × 44** para cualquier elemento interactivo.

### Botones (tamaño medio, nunca exagerado)

| Tipo | Alto | Ancho | Estilo |
|---|---|---|---|
| Principal (`PrimaryButton`) | **48** (máximo 52, solo en la sesión activa) | Completo, dentro del margen de 20 | Fondo `red`, texto `white` semibold 16, radio 10 |
| Secundario | **44** | Según contenido | Sin relleno, borde 1 px `steel`, texto `white` |
| De texto / enlace | 44 de área táctil | Según contenido | Solo texto `white` o `red` |
| Icono (atrás, +, ajustes) | 44 × 44 de área táctil | 44 | Icono de 22–24, sin fondo |

Reglas: máximo un botón principal por pantalla; separación mínima de 12 entre botones; los botones no crecen con el contenido ni se estiran en pantallas grandes.

### Imágenes

Las fotos en blanco y negro del mockup (disco de pesas, press de banca) son **ilustrativas**. No se incluyen hasta tener imágenes propias o con licencia. Mientras tanto, se usa un marcador de posición en `graphite` con el icono del ejercicio.

---

## 2. Componentes compartidos (`mobile/components/`)

| Componente | Descripción |
|---|---|
| `Screen` | Fondo `black`, margen de 20, respeta zonas seguras |
| `PrimaryButton` | Fondo `red`, texto `white` semibold, ancho completo, alto 48 (máx. 52), radio 10 |
| `SecondaryButton` | Borde 1 px `steel`, sin relleno, alto 44, ancho según contenido |
| `TabBar` | 4 pestañas: Inicio, Rutinas, Progreso, Perfil. Fondo `graphite`, icono + etiqueta; activa en `red`, inactiva en `white` al 60 % |
| `Avatar` | Círculo `graphite` con iniciales en `white` |
| `ListRow` | Título + subtítulo secundario + chevron a la derecha, separador `steel` |
| `HeroCard` | Imagen con título, metadatos y botón principal debajo |
| `WeekStrip` | 7 días (L M X J V S D): check `red` si hubo sesión, círculo vacío en `steel` si no |
| `SetRow` | Checkbox + n.º de serie + kg + reps (ver §3.3) |
| `RestTimer` | Icono de cronómetro, etiqueta "Descanso" y cifra grande a la derecha |
| `SegmentedControl` | Opciones en fila; la seleccionada con fondo `steel` y forma de píldora |
| `LineChart` | Línea y puntos `red`, cuadrícula en `steel`, ejes en texto secundario |
| `SettingsRow` | Icono + etiqueta + valor o interruptor; chevron si navega |

---

## 3. Pantallas

### 3.1 Splash
- Fondo `black`. Logo (rata musculosa con mancuerna) centrado, y bajo él el texto **GymRats** en blanco con el punto final en `red`.
- Solo se muestra mientras se inicializa SQLite y se cargan los datos. Sin animaciones largas.

### 3.2 Inicio (pestaña Inicio)
De arriba abajo:
1. Saludo "Hola, {nombre}" a la izquierda y `Avatar` con iniciales a la derecha.
2. **Hoy:** `HeroCard` con la rutina sugerida: nombre ("Push Day"), "{n} ejercicios · {min} min" y `PrimaryButton` "Empezar rutina".
3. **Esta semana:** `WeekStrip` calculado a partir de las fechas de inicio de las sesiones.
4. **Actividad reciente:** `ListRow` con la última sesión ("Pull Day", "Ayer · 60 min"). Al tocarla abre su detalle.

Estados: sin rutinas creadas → la tarjeta "Hoy" invita a crear la primera rutina. Sin sesiones → la sección de actividad reciente se oculta.

### 3.3 Ejercicio / sesión activa (la pantalla más importante)
Sin barra de pestañas. Flecha atrás a la izquierda, título (nombre del ejercicio) y subtítulo (grupo muscular) centrados.

De arriba abajo:
1. Imagen del ejercicio (opcional; marcador de posición si no hay).
2. **Tabla de series.** Encabezados: Serie, kg, Reps (texto secundario). Una `SetRow` por serie planificada:
   - **Completada:** checkbox relleno en `red` con check blanco.
   - **Pendiente:** checkbox vacío con borde `steel`.
   - **Serie actual:** los campos kg y reps se muestran como campos editables con fondo `steel`.
3. **Descanso:** `RestTimer` con la cifra en formato `mm:ss`.
4. `PrimaryButton` **"Completar serie"** fijo en la parte inferior.

Comportamiento:
- Peso y reps vienen **precargados** (última sesión de ese ejercicio, o los valores de la rutina si no hay historial). El usuario solo ajusta lo que cambió.
- **"Completar serie"** marca la serie actual y pasa a la siguiente. El checkbox de cada fila permite marcar o desmarcar manualmente cualquier serie.
- Al completar una serie: vibración corta, se guarda al instante en SQLite y **arranca el descanso**.
- Meta: registrar una serie en **menos de 5 segundos** y con una sola mano. Editar kg o reps abre el teclado numérico sin pasos intermedios.
- Mantener la pantalla encendida durante la sesión.
- El descanso se muestra como cuenta atrás desde el descanso configurado de la rutina o del perfil (en el mockup, 60 s). Lo que se guarda en `SetEntry.restSecs` es el **tiempo real transcurrido**, calculado con las marcas de tiempo de las series, para que sobreviva si se cierra la app.
- Al terminar la cuenta atrás: vibración y aviso. El cronómetro puede seguir contando para registrar el descanso real.

Estados: serie vacía en un ejercicio nuevo (valores en 0 hasta que el usuario los ponga), sesión reanudada (se restauran series, marcas y descanso desde la base de datos).

### 3.4 Rutinas (pestaña Rutinas)
- Título "Rutinas" y botón **+** a la derecha para crear una.
- Lista numerada de `ListRow`: nombre ("Push Day") y, debajo, los grupos musculares que trabaja ("Pecho, Hombro, Tríceps"). Los grupos se **derivan** de los ejercicios de la rutina, no se escriben a mano.
- Tocar una rutina abre su detalle y desde ahí se puede iniciar.
- Estado vacío: texto breve y botón para crear la primera rutina.

### 3.5 Progreso (pestaña Progreso)
- `SegmentedControl` con **Peso**, **Volumen** y **Récords**.
- Encabezado del ejercicio elegido ("Press de banca") y su valor actual a la derecha ("100 kg").
- `LineChart` con la evolución en el tiempo.
- Sección **Récords personales:** filas con ejercicio y marca máxima.
- Aclaración: "Peso" aquí significa la **carga levantada** en el ejercicio, no el peso corporal. Confirmar con el autor antes de construirlo.

### 3.6 Perfil (pestaña Perfil)
- Título "Perfil" y engranaje a la derecha.
- `Avatar` grande, nombre y subtítulo ("Usuario de GymRats").
- **Mi información:** peso, altura y edad. La edad se **calcula** desde la fecha de nacimiento, no se guarda como número.
- **Ajustes:** notificaciones (interruptor `red`), descanso predeterminado (valor en segundos, navega) y tema (Oscuro, navega).

---

## 4. Navegación

- Pestañas inferiores: **Inicio, Rutinas, Progreso, Perfil**, visibles en las cuatro pantallas principales.
- La sesión activa y el detalle de rutina se apilan encima de las pestañas, sin barra inferior.
- Expo Router: las rutas ya existentes (`mobile/app/`) se reorganizan con un grupo de pestañas; no se rehace la lógica de datos.

---

## 5. Lo que el mockup no cubre (pendiente de diseñar)

El agente debe seguir el mismo sistema visual y **documentar sus decisiones en `docs/handoff.md`**:
- **Editor de rutina:** crear, nombrar, elegir ejercicios con filtro por grupo muscular, ordenar (arrastrar), series y descanso por ejercicio.
- **Cómo pasar de un ejercicio al siguiente** dentro de una sesión (el mockup muestra un ejercicio por pantalla).
- **Añadir o quitar series** y añadir ejercicios a una sesión en curso.
- **Terminar sesión** (resumen y confirmación).
- **Detalle de una sesión pasada.**
- Estados vacíos, de carga y de error.
- Cómo se elige la rutina sugerida de "Hoy".

---

## 6. Relación con el modelo de datos

- **Series planificadas:** la pantalla de ejercicio asume que las series existen desde que empieza la sesión y se marcan como completadas (`isCompleted`, `completedAt`).
- **Inicio:** "Esta semana" y "Actividad reciente" se calculan desde `Workout.startedAt`, sin tablas nuevas.
- **Perfil:** nombre, altura y fecha de nacimiento requieren campos nuevos en el usuario local. Peso corporal y medidas pertenecen al seguimiento físico, que aún no existe en el esquema.
- **Progreso:** récords, volumen y evolución de carga se derivan de `SetEntry`; no necesitan tablas propias.

---

## 7. Reglas para el agente de Diseño

- Leer primero los **Principios de diseño**: si una decisión los contradice, gana el principio.
- Usar siempre los tokens de `theme.ts`; ningún color o tamaño suelto en pantallas.
- Respetar las medidas de botones del §1; no inventar tamaños nuevos.
- Las pantallas leen y escriben **solo a través de los repositorios**; nada de datos escritos a mano en los componentes.
- Todo funciona sin internet.
- Textos de interfaz en **español**, nombres de código en inglés.
- Si una pantalla no está en este documento, replicar los patrones existentes (`ListRow`, `PrimaryButton`, `SegmentedControl`) en lugar de inventar componentes nuevos.
- Verificar con `tsc` y, cuando sea posible, abrir la app en un emulador o dispositivo y reportar lo que realmente se vio.
