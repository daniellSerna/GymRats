# Plan de pruebas de persistencia

## Alcance y estado

Este plan cubre `api/prisma/schema.prisma`, el esquema SQLite (`mobile/db/schema.sql` y `mobile/db/database.ts`) y los repositorios de `mobile/db/repositories/`. Se revisó el código estáticamente; no hay `package.json`, configuración de pruebas ni pruebas existentes en el workspace, así que no se inventó ni ejecutó un comando de test. Las pruebas ejecutables quedan pendientes de definir cuando exista la infraestructura del proyecto.

Priorizar pruebas de integración con una base SQLite aislada por prueba y la misma versión de `expo-sqlite` que use la app. Aplicar `initializeDatabase` en la conexión de prueba, y comprobar resultados consultando la base además de los valores que devuelve cada repositorio. Cuando haya API, repetir las verificaciones de integridad para PostgreSQL y comprobar explícitamente la paridad de restricciones.

## Inicialización, esquema e IDs

- Inicializar una base vacía y verificar tablas, columnas, índices y relaciones; contrastar nombres y tipos con Prisma, incluidos `"order"` entre comillas y las fechas ISO almacenadas como texto localmente.
- Inicializar dos veces: el catálogo base debe seguir teniendo una sola copia de cada ejercicio e ID estable.
- Comprobar que `PRAGMA foreign_keys` está habilitado en la conexión usada por los repositorios y que se rechazan referencias inexistentes.
- Para cada alta, comprobar que el ID generado tiene forma UUID v4 y que ese mismo ID queda persistido. Verificar que IDs del catálogo son estables entre inicializaciones.
- Comprobar que `updatedAt` está presente y es ISO UTC al crear; después de cada operación de actualización debe avanzar y persistirse. No exigir que avance si dos escrituras ocurren en el mismo milisegundo: comparar con el valor anterior y controlar el reloj en la infraestructura de pruebas.
- Comparar DDL de `schema.sql` y `INITIAL_SCHEMA` de `database.ts` para evitar divergencias en tablas, restricciones, índices y datos iniciales.

## Catálogo de ejercicios

- Listar el catálogo inicial: contiene los ejercicios sembrados, está ordenado por grupo muscular y nombre, y mapea `isCustom` de entero SQLite a booleano.
- Consultar por ID existente e inexistente.
- Crear ejercicio personalizado: recorta espacios en nombre y grupo, conserva propietario opcional, genera ID/fecha y devuelve `isCustom: true`.
- Editar ejercicio personalizado: actualiza nombre, grupo y `updatedAt`; ejercicio base inexistente o con `isCustom = 0` no se modifica.
- Borrar ejercicio personalizado no utilizado y verificar que desaparece; el catálogo base no se borra mediante el repositorio.
- Intentar borrar un ejercicio referenciado por una rutina o por el historial: la FK `RESTRICT` debe impedirlo y conservar los datos relacionados.
- Validar que un propietario inexistente no puede asignarse. Decidir y probar también la política para ejercicio personalizado sin propietario, actualmente permitida por el esquema/repositorio.

## Rutinas y claves foráneas

- Crear una rutina y listar por `userId`; verificar nombre recortado, ID y `updatedAt`. Un usuario no debe ver rutinas de otro en la consulta filtrada.
- Añadir ejercicios con y sin `targetSets`/`restSecs`; listarlos en orden ascendente y desempatar por ID.
- Referencias a rutina o ejercicio inexistentes deben fallar por FK.
- Borrar rutina elimina sus `RoutineExercise` en cascada, sin borrar el ejercicio del catálogo.
- Borrar un usuario elimina sus rutinas; borrar un ejercicio utilizado por una rutina debe ser rechazado.
- Evaluar validaciones de dominio para nombre vacío, `order`, `targetSets` positivo y descanso no negativo. El esquema actual no valida todos estos rangos de forma equivalente en Prisma y SQLite; consultar hallazgos en `docs/handoff.md`.

## Sesiones, ejercicios de sesión y borrados

- Crear sesión con `startedAt` explícito y por defecto; `endedAt` comienza en `null`. La lista filtra por usuario y ordena `startedAt` descendente.
- Finalizar sesión con hora explícita y por defecto; verificar `endedAt` y `updatedAt`. También probar ID inexistente y política ante finalizar más de una vez.
- Añadir ejercicios a una sesión, listar por `order` e ID, y rechazar sesión/ejercicio inexistentes.
- Borrar sesión directamente en SQLite: sus ejercicios y series se eliminan en cascada, mientras el catálogo permanece.
- Borrar usuario: elimina sesiones y sus hijos; ejercicio usado en historial sigue protegido por `RESTRICT`.
- Revisar si la app necesita un borrado de sesión en el repositorio; actualmente no se expone.

## Series: CRUD e integridad

- Crear serie y verificar valores devueltos/persistidos, fecha por defecto o explícita, descanso `null` o numérico, precisión decimal de `weightKg`, UUID y `updatedAt`.
- Listar series por número ascendente.
- Editar número, reps, peso y descanso: verifica persistencia y `updatedAt`.
- Borrar serie y confirmar que no afecta a otras series.
- Referencia a `WorkoutExercise` inexistente debe fallar.
- Rechazar `setNumber <= 0`, `reps <= 0`, `weightKg < 0`, `restSecs < 0` y número de serie duplicado dentro del mismo ejercicio de sesión; permitir peso cero y descanso `null`.
- Al borrar el padre de una serie, comprobar cascada. Al borrar una sesión, verificar cascada a través de `WorkoutExercise`.
- Comparar los mismos casos inválidos en PostgreSQL: las restricciones de rango declaradas en SQLite no están expresadas en el esquema Prisma, por lo que actualmente se espera una diferencia hasta que se acuerde y aplique un contrato común.

## Flujo de registro rápido y temporizador

- Con una sesión anterior con varias series, abrir una nueva sesión, verificar que se precargan reps/peso de la serie correspondiente (o de la última serie como fallback), y confirmar sin editar. Medir desde que el formulario está listo hasta que la serie queda guardada y visible: el requisito es menos de 5 s; no se pudo medir sin ejecutar la app.
- Confirmar una primera serie: debe guardarse con `restSecs: null` y luego arrancar el temporizador. Esperar un intervalo controlado, confirmar otra serie y comprobar que la segunda guarda el tiempo real transcurrido en segundos, con redondeo hacia abajo, y que `completedAt` representa la confirmación.
- Confirmar varias series, omitir un descanso y alternar ejercicios. Verificar que la omisión detiene el reloj sin reemplazar el tiempo ya transcurrido y que el valor persistido corresponde al intervalo medido.
- Validar que una escritura fallida no añade una serie a la UI ni arranca un nuevo temporizador; un doble toque mientras guarda no debe crear series duplicadas.
- Probar persistencia sin red, reabrir la sesión y recuperar series confirmadas; datos no confirmados no deben aparecer como completados.
- El temporizador está implementado en `mobile/components/useRestTimer.ts` y conectado al guardado en `mobile/app/session/[workoutId].tsx`. Su estado (`startedAt`) vive en un `useRef`, no en SQLite. Probar salida/cierre de la pantalla durante el descanso y reinicio de la app: tras reanudar, verificar si se conserva el intervalo y si la siguiente serie recibe `restSecs` correcto. La revisión estática indica que un temporizador perdido queda sin inicio y la siguiente serie guardará `null`.

## Integración entre capas

- **Back–Diseño:** ejecutar el flujo de sesión móvil contra la API usando UUID v4 y las formas de los DTO; comprobar aceptación de series, `restSecs`, `completedAt`, `updatedAt`, errores y consistencia tras reiniciar el servidor. Actualmente no hay cliente API móvil y los servicios Back usan mapas en memoria, por lo que la persistencia compartida está bloqueada.
- Comprobar equivalencia de validaciones en DTO, SQLite y PostgreSQL para `targetSets`, `restSecs`, `setNumber`, `reps` y `weightKg`, incluyendo nulos, límites y valores negativos. El esquema Prisma no expresa todas las restricciones de rango locales; documentado en `docs/handoff.md`.
- **SQLite–API:** insertar una entidad local con UUID y enviarla sin cambiar IDs; verificar las mismas relaciones/FKs, duplicados por número de serie, `updatedAt` e ISO UTC, además de lectura posterior desde SQLite/API. Probar que ejercicios, rutinas, sesiones y series inválidos reciben el mismo rechazo en ambas capas.
- Verificar aislamiento por propietario con dos usuarios. No enviar datos de usuario a la API mientras los filtros sean parámetros de consulta y no haya autenticación/autorización.
- Para guardar una rutina o crear una sesión desde ella, inyectar fallo en una inserción de hijo y verificar atomicidad/recuperación: las operaciones actuales crean padre e hijos en varias escrituras sin transacción.
- Iniciar una sesión con descanso/series objetivo personalizados; salir por las rutas de Rutinas e Historial y reanudar. Verificar que se conservan los ajustes: al reanudar actualmente solo se pasa `workoutId`, y la pantalla vuelve a los valores predeterminados 3/90.

## Incidencias de revisión

La revisión fue estática. No hay `package.json`, configuración de pruebas ni runner; no se ejecutaron builds ni comandos. No se midió el objetivo de cinco segundos, el comportamiento de Expo/SQLite en dispositivo ni la compilación. Los hallazgos y bloqueos se registran en `docs/handoff.md`. No se crearon pruebas no ejecutables ni se modificó código de producción/esquemas.
