# 🧮 Multiplicaciones

Juego educativo para aprender y practicar las tablas de multiplicar, mejorar el cálculo mental y competir con otros jugadores.

**[🎮 Jugar online](https://yitandos.github.io/Multiplicaciones/)**

## Modalidades

- **📖 Consultar tablas:** repaso de las tablas del 0 al 10.
- **💪 Entrenamiento:** multiplicaciones sin límite de tiempo, aciertos, fallos y nota de 0 a 10 con un decimal (10 × aciertos / respuestas).
- **🚀 Misión Especial:** consigue puntos y títulos resolviendo multiplicaciones contrarreloj.

| Desafío | Duración |
| --- | ---: |
| Misión rápida | 1 minuto |
| Gran desafío | 3 minutos |
| Desafío épico | 5 minutos |

La misión empieza con una cuenta atrás de 3 segundos sin botón de cancelar que no consume tiempo de juego. Durante la misión se muestran el cronómetro, los puntos y los aciertos; al finalizar aparecen los puntos, los aciertos, el título, la barra de niveles y una tabla con el récord personal (en puntos) y puesto de ranking actual para cada periodo.

## Puntuación v3

La dificultad y la ocurrencia de cada tabla son independientes. Las tablas del 1 al 10 tienen la misma ocurrencia, y el selector muestra la dificultad de cada una con cinco estrellas (las rellenas indican el nivel).

| Tabla | Dificultad (sobre 5) | Peso de ocurrencia |
| ---: | ---: | ---: |
| 1 | 2 | 1 |
| 2 | 3 | 1 |
| 3 | 4 | 1 |
| 4 | 4 | 1 |
| 5 | 3 | 1 |
| 6 | 5 | 1 |
| 7 | 5 | 1 |
| 8 | 5 | 1 |
| 9 | 5 | 1 |
| 10 | 2 | 1 |

La tabla del 0 solamente se puede consultar; el cero aparece ocasionalmente como segundo factor de una pregunta (peso 0,25 frente a 1 de cada factor del 1 al 10, aproximadamente un 2,44% de las preguntas).

Para una selección S de n tablas:

1. Media ponderada: **μ(S) = Σ(dificultad × ocurrencia) / Σ(ocurrencia)**.
2. Media máxima μmax(n): la mayor media ponderada posible entre todas las combinaciones de n tablas.
3. Dificultad relativa: **μ(S) / μmax(n)**.
4. Bonificación por variedad: **1 + 0,10 × (n − 1)** (0% con una tabla, 10% con dos, 90% con diez).
5. **Puntos = redondear(aciertos × 5 × dificultad relativa × bonificación)**.

Se redondea únicamente el resultado acumulado, no cada acierto. Los fallos no restan puntos de manera directa; consumen tiempo y desempatan si dos marcas tienen la misma puntuación. El factor de puntos depende del conjunto seleccionado y no de la tabla concreta que haya salido en una pregunta.

Ejemplos con 20 aciertos:

| Tablas | Puntos |
| --- | ---: |
| 1 | 40 |
| 2 | 60 |
| 3 | 80 |
| 5 | 60 |
| 8 | 100 |
| 1 y 8 | 77 |
| 7 y 8 | 110 |
| Todas (1–10) | 190 |

El frontend y el backend calculan los puntos de forma independiente. El servidor no acepta puntos enviados directamente por el navegador; recalcula el resultado con las tablas seleccionadas y el número de aciertos.

## 🏅 Títulos

Los títulos **no dependen de la puntuación**: se mantienen vinculados al número de aciertos de cada misión. Los umbrales de 3 y 5 minutos son los de 1 minuto multiplicados por 3 y por 5 respectivamente.

| Título | Color | 1 min | 3 min | 5 min |
| --- | --- | ---: | ---: | ---: |
| 📖 Aprendiz | Gris pizarra | 0 | 0 | 0 |
| 🛡️ Guardián | Verde petróleo | 8 | 24 | 40 |
| 🦸 Héroe | Índigo | 12 | 36 | 60 |
| ⚡ Superhéroe | Magenta | 15 | 45 | 75 |
| 🌟 Leyenda | Dorado | 18 | 54 | 90 |

La barra final muestra los nombres e iconos centrados, con la flecha dentro del rango logrado. No muestra los límites numéricos entre títulos.

## 👤 Jugadores

- La cabecera común muestra nombre, ID de acceso y grupo del jugador actual. El botón **Cambiar** abre la lista actualizada de jugadores; **Editar** permite cambiar el nombre, el ID o el grupo del jugador identificado.
- **Jugadores conocidos** aparecen primero (el actual en primer lugar y el resto A-Z); se reconocen por el candado abierto. Los **Otros jugadores** aparecen ordenados A-Z, con un buscador que no distingue tildes ni mayúsculas. Las listas tienen desplazamiento propio y las clases aparecen alineadas junto al candado.
- **Crear jugador** abre una pantalla propia: nombre o alias de 2 a 30 caracteres, grupo e ID de acceso del 0 al 99. Se recomienda un número fácil de recordar, como el día del cumpleaños. Se muestra con dos cifras (por ejemplo, 07); se admite escribir 7 o 07.
- El nombre es único, ignorando mayúsculas/minúsculas y espacios redundantes, incluso entre jugadores inactivos. Distintos jugadores pueden elegir el mismo ID de acceso.
- Si un perfil existente aún no tiene ID de acceso en Sheets, cuando se selecciona se pide elegirlo. Si ya tiene un código, un navegador nuevo deberá introducirlo. Para los jugadores con un código provisional que nunca han accedido, el administrador debe dejar vacía su celda `ID_ACCESO` antes de que elijan uno por primera vez.
- Una vez identificado, el navegador conserva la sesión del jugador. Cambiar entre jugadores conocidos no exige volver a escribir el ID. Si falta el código local, se recupera de Sheets con la sesión firmada.
- **Editar** conserva el ID interno y la fecha de creación, permite cambiar el nombre, el código y la clase, y mantiene todos los récords. Los dispositivos autorizados conservan su sesión aunque cambie el número de acceso; los nuevos utilizan el código vigente.
- Si se borran todas las sesiones y el jugador olvida su ID, puede crear otro perfil con un alias diferente. Comenzará con récords nuevos, sin borrar ni transferir los anteriores.
- El listado público contiene el alias y la clase, no el código de acceso ni la fecha de creación. En Sheets, `Jugadores` conserva el ID interno único y permanente (`ID`), alias, estado, fecha de creación, `ID_ACCESO` y `GRUPO`. No se debe cambiar ni reutilizar el ID interno.

## Grupos

Cada jugador debe elegir un único grupo entre **Ninguno, Clase 2ºA, Clase 2ºB, Clase 2ºC y Clase 2ºD**. El campo se guarda en la columna F (`GRUPO`) de la pestaña `Jugadores`.

- Los nuevos jugadores deben elegir un grupo al crear su perfil. No hay un grupo preseleccionado.
- Si el campo GRUPO está vacío, el jugador elige su grupo antes de acceder al menú, incluso si ha recuperado una sesión antigua o ya tenía una sesión guardada en el dispositivo. La selección se guarda en Sheets y no se solicita de nuevo mientras tenga un grupo válido.
- **Ninguno** es una elección válida, distinta de una celda vacía. Si una versión anterior asignó Ninguno automáticamente y quieres que esos jugadores elijan, borra únicamente sus celdas de la columna F. No se modifican los IDs, las sesiones ni los récords.
- Identifícate como el jugador y pulsa **Editar** en la cabecera. Selecciona la clase y guarda los cambios.
- El administrador también puede editar la columna F directamente en Sheets, utilizando los nombres de grupo exactos.
- Cambiar de grupo no modifica el ID interno, el código de acceso, los récords ni las puntuaciones. El jugador pasa a la clasificación histórica de su grupo actual, con sus mejores marcas ya existentes.
- La opción Ninguno no tiene clasificación de clase: el jugador sigue participando en el ranking global.

### Recuperar navegadores de una versión sin identificación

Al recargar el juego, si el navegador conserva una selección con el formato antiguo (`{ "current": "ID interno" }`), la API recupera automáticamente ese jugador y devuelve una sesión nueva sin solicitar el código. Si el perfil todavía no tiene ID de acceso, se le pide que elija uno. Las sesiones firmadas antiguas se convierten automáticamente al formato v2. Si el código había cambiado, se valida la firma antigua con el código que ya estaba guardado en el dispositivo. Si faltase ese código local y hubiese cambiado en Sheets antes de migrar, será necesario identificarse una vez. Las sesiones v2 no dependen del nombre ni del código de acceso. Se conservan en local las sesiones de todos los jugadores identificados y el último jugador elegido.

La recuperación antigua se inicializa automáticamente al cargar la lista de jugadores o realizar la primera operación de esta versión. No es necesario ejecutar manualmente `habilitarMigracionLegada`. Las autorizaciones de compatibilidad corresponden únicamente a jugadores activos con ID de acceso ya existente en ese momento; no caducan por tiempo. Una recuperación correcta, un inicio de sesión con el ID o una sesión válida consume la autorización pendiente de ese perfil. Modificar el ID de acceso invalida su autorización antigua. No se crean columnas ni registros de inicio de sesión en Sheets; Apps Script conserva únicamente las autorizaciones de migración todavía pendientes.

**Limitación:** antes de la identificación, el navegador solo guardaba el ID público del último jugador, no una credencial. No se puede comprobar que esa selección realmente perteneciera al navegador antiguo. Por tanto, mientras un perfil tenga una autorización de migración pendiente, alguien que conozca su ID interno y manipule el almacenamiento o la API podría acceder sin introducir el código. El administrador puede ejecutar `cerrarMigracionLegada` para bloquear todas las recuperaciones pendientes cuando se haya completado la transición; `habilitarMigracionLegada` permite reabrir las pendientes, pero no vuelve a crear las consumidas. Después de recuperar un perfil, los demás navegadores antiguos que no tengan su propia sesión firmada deberán introducir el ID. Los dispositivos nuevos siguen solicitando el ID desde la interfaz normal; no se ofrece la recuperación antigua a una instalación sin selección guardada.

## ⭐ Récords personales

Tarjetas por duración (1, 3 y 5 minutos) con puntos y número de tablas, sin título. Los récords diarios, semanales, mensuales e históricos se almacenan en `Records` por ID de jugador; se sincronizan entre dispositivos. Cada jugador conserva hasta 12 marcas, independientemente de si entra en el Top 20. Al terminar una misión se muestran los puntos de la mejor marca y el puesto actual en cada periodo, aunque esa misión no haya superado el récord. Se destaca un nuevo récord o un nuevo puesto cuando corresponde; si no está clasificado, se muestra Fuera del Top 20.

## 🥇 Ranking global

Top 20 independiente por duración y periodo. El selector muestra primero Histórico (selección inicial), después Hoy, Semana y Mes, igual que Mis récords.

| Periodo | Formato de ejemplo | Caducidad |
| --- | --- | --- |
| Histórico | Todos los tiempos | Sin caducidad automática |
| Diario | 21 de diciembre del 2026 | Cada día a medianoche |
| Semanal | Semana 52 | Cada lunes a medianoche |
| Mensual | Diciembre | Primer día de cada mes |

Los periodos usan `Europe/Madrid` y la numeración semanal ISO 8601.

### Clasificación

1. Mayor puntuación.
2. Menor número de fallos, en caso de empate.
3. Fecha y hora más antigua, si persiste el empate.

El mismo criterio se aplica a los récords personales. La bonificación aumenta con el número de tablas, aunque el valor medio de la selección también influye en la puntuación final. Cada jugador puede ocupar una única posición por duración y periodo. Una marca mejor sustituye a la anterior. Todas las misiones finalizadas optan a los cuatro periodos.

Se conservan hasta 240 registros activos en `Ranking`, que se reconstruye desde los récords personales de los jugadores activos en cada consulta de ranking o envío de una misión. Los jugadores inactivos no ocupan puestos del Top 20: sus récords siguen guardados en `Records` (con la caducidad habitual de los periodos temporales). Los periodos caducados se eliminan al consultar o enviar resultados, no mediante una tarea programada.

### Rankings históricos por clase

En la misma pantalla de ranking, debajo de los cuatro periodos globales del selector, aparece el grupo de opciones **Clases - Histórico** con las cuatro clases.

Los rankings de clase son exclusivamente históricos, con un Top 20 independiente para 1, 3 y 5 minutos. Se calculan desde los mejores récords históricos de **todos los jugadores activos de la clase**, no desde los 20 primeros globales. Son vistas de `Records` que utilizan la pertenencia actual de `Jugadores`; no se crean hojas duplicadas ni se reinicia ninguna marca. El resultado de Misión Especial sigue mostrando los cuatro puestos globales.

## Preguntas y corrección

Las preguntas se eligen con `crypto.getRandomValues`, usando los pesos de ocurrencia indicados. Las preguntas pueden repetirse. El resultado correcto aparece en la misma línea de la multiplicación, en verde con ✓ o rojo con ✗. Se responde pulsando Comprobar o Enter.

| Modalidad | Avance tras acierto | Avance tras fallo |
| --- | ---: | ---: |
| Entrenamiento | 1 s | 3 s |
| Misión Especial | 150 ms | 800 ms |

## Arquitectura

| Componente | Tecnología |
| --- | --- |
| Interfaz y lógica | HTML5, CSS3 y JavaScript Vanilla |
| Alojamiento | GitHub Pages |
| Datos locales | Web Storage API (`localStorage`) |
| API | Google Apps Script |
| Datos globales | Google Sheets |

El frontend usa módulos ES nativos, sin frameworks ni compilación.

```text
main.html              Página del juego
index.html             Entrada de GitHub Pages
css/                   Estilos y adaptación móvil
js/app.js              Inicialización
js/config.js           Configuración común
js/scoring.js          Dificultad, ocurrencia y cálculo de puntos
js/dom.js              Acceso al DOM
js/navigation.js       Navegación
js/viewport.js         Ajuste del juego al área visible con teclado móvil
js/tables.js           Tablas y generación aleatoria
js/game.js             Motor compartido
js/practice.js         Configuración de entrenamiento
js/competition.js      Temporización de misión
js/titles.js           Títulos, colores, iconos y escala gráfica
js/players.js          Listas, búsqueda, identificación, alta y edición de jugadores
js/storage.js          Sesiones recordadas y último jugador seleccionado
js/periods.js          Periodos y fechas
js/records.js          Récords personales
js/ranking.js          Ranking global y rankings históricos por clase
js/api.js              Comunicación HTTP y recuperación de confirmaciones
backend/Codigo.gs      Backend de Apps Script
```

## Normalizar los nombres de las hojas existentes (una vez)

Si ya existen `Ranking_v2` y `Records_v2`, son las hojas que contienen las puntuaciones vigentes. Esta actualización recupera los nombres definitivos `Ranking` y `Records`:

| Hoja anterior | Acción |
| --- | --- |
| `Ranking` (antigua) | Eliminar |
| `Records` (antigua) | Eliminar |
| `Ranking_v2` | Renombrar a `Ranking` |
| `Records_v2` | Renombrar a `Records` |
| `Jugadores` | Conservar sin cambios |

1. Haz una copia de seguridad de Google Sheets: las dos pestañas antiguas se eliminan definitivamente.
2. Sustituye el código completo de Apps Script por `backend/Codigo.gs` y guarda.
3. Publica una nueva versión de la misma implementación web, conservando su URL. El backend actualizado admite provisionalmente las hojas `_v2`, para que el juego pueda seguir funcionando.
4. Selecciona la función **`migrarHojasRanking`** en el editor de Apps Script y pulsa Ejecutar.
5. Comprueba que las hojas vigentes ahora se llaman `Ranking` y `Records` y conservan sus datos.

La migración verifica el esquema de las dos hojas vigentes antes de eliminar las antiguas. Renombra las propias hojas, manteniendo sus IDs, datos y formato, sin ejecutar un recálculo. Puede repetirse si ya se habían renombrado o si una ejecución quedó interrumpida. No ejecutes `setup` para esta operación. La consulta `?action=health` indica `sheetNamesVersion: 2` cuando el código de compatibilidad está publicado (no acredita por sí sola que ya se haya realizado la migración).

**Criterio para futuras ampliaciones:** si una actualización necesita sustituir una hoja, primero renombrar la existente como copia histórica (por ejemplo `Ranking_backup_20270115`) y después crear la nueva con el nombre canónico `Ranking` o `Records`. No versionar las hojas de trabajo activas. Conservar los datos cuando sean compatibles y no eliminar copias históricas sin autorización.

## Actualizar desde la versión con puntuación v3 o identificación

La actualización de perfiles mantiene la puntuación, los títulos y las marcas guardadas, así como la URL de la API. Las sesiones firmadas se actualizan automáticamente al formato v2 cuando se recuperan.

1. Haz una copia de seguridad de Google Sheets.
2. En Extensiones → Apps Script, sustituye el código completo por `backend/Codigo.gs` y guarda.
3. En el selector de funciones, elige **`prepararGrupos`** y pulsa Ejecutar. Autoriza los permisos si se solicitan. Añade la columna F (`GRUPO`) a `Jugadores` y deja vacíos los grupos pendientes de elegir, conservando las clases y las elecciones de Ninguno ya asignadas. También prepara la columna E (`ID_ACCESO`) si no existía, sin cambiar los códigos anteriores. Los jugadores sin código conservan la celda vacía hasta que elijan su ID; no se asignan números aleatorios. Puede repetirse sin modificar los grupos o códigos existentes. No toca las marcas.
4. Asigna las clases de los jugadores existentes en la columna F, si lo deseas. Puedes dejar la columna E vacía para que el jugador elija su ID al entrar o asignarlo tú. Los ID existentes no se borran ni se cambian automáticamente. En ningún caso modifiques la columna A (`ID`).
5. En Implementar → Gestionar implementaciones, edita la implementación web actual, elige Nueva versión y pulsa Implementar. Mantén su URL.
6. Si existen hojas con sufijo `_v2`, ejecuta `migrarHojasRanking` siguiendo la sección anterior. Sube el frontend actualizado a GitHub, respetando las carpetas. Espera al despliegue de GitHub Pages y recarga.
7. Los jugadores con sesiones actuales continúan con ellas; la selección antigua se migra automáticamente si tiene una autorización pendiente. Los demás introducen su ID de acceso una vez por navegador o lo eligen si todavía no tiene ninguno. Comprueba el cambio de grupo y la clasificación de cada clase.

Si ya tienes las columnas `ID_ACCESO` y `GRUPO` de la versión anterior, para esta mejora publica primero el frontend actualizado y después sustituye el código de Apps Script y publica una nueva versión de la misma implementación. Los grupos vacíos deberán elegirse al entrar; verifica también la edición del perfil y la conservación de sesiones. Si todavía existen las hojas `_v2`, ejecuta `migrarHojasRanking` después de publicar Apps Script. No ejecutes `setup` ni hace falta volver a preparar las columnas.

La acción `?action=health` debe indicar `scoreVersion: 3`, `receiptVersion: 1`, `authVersion: 1`, `groupsVersion: 1` y `accessVersion: 2`. La revisión de recuperación automática devuelve además `legacyMigrationVersion: 3` y la selección obligatoria de grupo pendiente devuelve `groupSelectionVersion: 1`. La revisión de perfiles devuelve también `sessionVersion: 2` y `profileVersion: 1`. Los clientes antiguos deberán recargar la web para utilizar la nueva identificación.

## Actualizar desde la versión de puntuación v2

Si ya tienes las pestañas `Ranking_v2` y `Records_v2`, no necesitas ejecutar `setup` de nuevo. Sigue los pasos de la actualización desde v3, incluida la ejecución de `prepararGrupos`. Se conservan los mismos jugadores, IDs, fechas, aciertos, fallos, tablas y hojas de las marcas vigentes; las hojas actuales pasan a llamarse `Ranking` y `Records`.

La versión 3 cambia la dificultad de las tablas 3, 4 y 5. El servidor recalcula la columna `PUNTOS` de las marcas guardadas a partir de sus tablas y aciertos; reconstruye el ranking con la nueva escala. Es posible ejecutar `recalcularPuntuaciones` manualmente desde Apps Script para actualizar ambas hojas de inmediato. No es obligatorio: las consultas y las nuevas misiones aplican la escala automáticamente. Es recomendable realizar una copia de seguridad de la hoja antes de la actualización.

Como solo se conserva la mejor marca de cada jugador, duración y periodo, no se puede recuperar una partida descartada que hubiese pasado a ser mejor bajo la nueva escala. El versionado impide guardar resultados de clientes que todavía usan la escala v2.

La acción `?action=health` debe devolver `scoreVersion: 3`, `receiptVersion: 1`, `authVersion: 1`, `groupsVersion: 1` y `accessVersion: 2`. La revisión de recuperación automática devuelve además `legacyMigrationVersion: 3` y la selección obligatoria de grupo pendiente devuelve `groupSelectionVersion: 1`. La revisión de perfiles devuelve también `sessionVersion: 2` y `profileVersion: 1`. Si falla la confirmación de una misión, comprueba el motivo que aparece en el juego y las ejecuciones de Apps Script. No se debe interpretar una respuesta opaca de red como un guardado confirmado.

## Actualizar desde la versión anterior al sistema de puntos

**Importante: el nuevo sistema de puntuación no es compatible con los rankings antiguos.** Si todavía no hay hojas del sistema de puntos, renombra primero las pestañas antiguas `Ranking` y `Records` (por ejemplo, `Ranking_v1` y `Records_v1`). Las nuevas puntuaciones empezarán en las hojas con los nombres definitivos `Ranking` y `Records`. Se mantiene el histórico archivado y la pestaña `Jugadores` con todos sus IDs. Si ya hay hojas vigentes `_v2`, sigue la migración de nombres descrita anteriormente, no este procedimiento.

1. Abre tu Google Sheets existente → Extensiones → Apps Script.
2. Sustituye el código del backend por `backend/Codigo.gs` completo.
3. Renombra primero las hojas antiguas como se indica arriba. Guarda y ejecuta la función `setup` **una vez**. Autoriza los permisos si se solicitan. Se añaden las columnas `FECHA_CREACION`, `ID_ACCESO` y `GRUPO` a `Jugadores` y se crean las dos pestañas nuevas.
4. En Implementar → Gestionar implementaciones, edita la implementación web existente, selecciona **Nueva versión** y pulsa Implementar. Mantén su URL actual.
5. Sube el frontend actualizado a GitHub conservando las carpetas y espera a que termine el despliegue de Pages. La entrada es `index.html`, que redirige a `main.html`.
6. Recarga el juego en Safari. Comprueba la lista de jugadores, crea un alias de prueba y finaliza una misión para verificar puntos, récord y ranking.

El backend rechaza resultados de clientes que todavía utilizan el sistema anterior. Si el juego muestra un aviso de API desactualizada, verifica que publicaste la nueva versión de Apps Script y que GitHub Pages terminó el despliegue.

### Instalación desde cero

En una hoja nueva, ejecuta `setup` desde Apps Script y publica como aplicación web ejecutada por su propietario, con acceso para los jugadores. Configura la URL de la implementación en `js/config.js`. Los jugadores pueden darse de alta desde el juego, o crearse manualmente en la pestaña `Jugadores`:

| ID | NOMBRE | ACTIVO | FECHA_CREACION | ID_ACCESO | GRUPO |
| ---: | --- | --- | --- | ---: | --- |
| 1 | Jugador 1 | TRUE | | 07 | Clase 2ºA |
| 2 | Jugador 2 | TRUE | | 24 | Ninguno |

Para probar localmente ejecuta `python -m http.server 8000` desde la carpeta y abre `http://localhost:8000/`. No uses `file://` con los módulos ES.

## Privacidad y limitaciones

- El ID de acceso tiene solo 100 valores posibles. Es una identificación sencilla para evitar confusiones entre niños, **no una contraseña segura**. No utilizarlo para proteger información sensible.
- El servidor limita a cinco intentos fallidos por jugador y bloquea otros intentos durante cinco minutos. Un perfil existente sin ID aún no está protegido: la primera persona que seleccione ese perfil puede elegir su código. Si no deseas permitirlo, asigna el código desde Google Sheets antes de compartir el juego. Emite una sesión firmada al identificar al jugador; las consultas de récord personal, la edición de perfiles, los cambios de grupo y los envíos de resultados requieren esa sesión. Las sesiones v2 están vinculadas al ID interno: cambiar el código de acceso no revoca los dispositivos autorizados. Los perfiles inactivos no pueden utilizar sus sesiones mientras sigan inactivos.
- La lista de alias y grupos activos y los rankings son públicos; el ID de acceso y la fecha de alta no se facilitan en esas consultas. El administrador puede ver el código en Google Sheets. Conviene utilizar alias, especialmente para menores, y restringir el acceso de terceros a la hoja.
- Un dispositivo compartido permite acceder sin código a cualquier jugador ya registrado en él. `localStorage` conserva la última selección y las sesiones (incluido el ID de acceso que se muestra en la cabecera) de los jugadores identificados en ese navegador. Si solo falta el ID de acceso en local pero se conserva la sesión firmada, el servidor devuelve el ID y se restaura. Al borrar todas las sesiones o utilizar un navegador nuevo, hay que introducir el ID vigente. Si se ha olvidado, se puede crear un perfil diferente sin recuperar los récords del anterior. Una selección local de versiones anteriores sin sesión firmada no demuestra identidad; la recuperación automática solo se permite para autorizaciones antiguas pendientes. Se pueden cerrar manualmente desde Apps Script. Los récords siguen en Google Sheets.
- No hay protección completa frente a altas masivas o aciertos manipulados desde un cliente modificado. El servidor recalcula los puntos, pero no verifica cada multiplicación.
- Se necesita conexión a Internet para cargar jugadores, iniciar sesión y guardar resultados. Si el navegador pierde la respuesta de guardado, el juego consulta el acuse por GET y, si falta, reenvía una vez la misma misión. El backend usa un ID de envío y un acuse temporal en caché para evitar duplicados. Si no puede confirmarse, el botón Reintentar guardado reutiliza el ID mientras se conserva la pantalla de resultado. No hay cola persistente de partidas.

## Licencia

Consulta el archivo `LICENSE` del repositorio, si existe.

### Versión de recursos

`20261223.1` para los módulos JavaScript y los estilos. Si se modifica un módulo, actualizar conjuntamente su referencia y las importaciones internas correspondientes.
