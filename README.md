# 🧮 Multiplicaciones

Juego educativo para aprender y practicar las tablas de multiplicar, mejorar el cálculo mental y competir con otros jugadores.

**[🎮 Jugar online](https://yitandos.github.io/Multiplicaciones/)**

## Modalidades

- **📚 Aprendizaje:** agrupa Aprender, Tablas y Trucos. Las tres opciones tienen colores distintos. Trucos explica el cambio de orden de los factores y presenta patrones y comprobaciones del 0 al 10, incluidos los dobles, los patrones de unidades, la suma de cifras y los trucos visuales de los dedos y de las decenas/unidades de la tabla del 9. Accesos desde la lección, Tablas (con la tabla actual) y el Básico.
- **💡 Aprender:** lección visual de once pasos: comparación inicial visual de sumar 8 diez veces con 8 × 10, dos retos de cofres con monedas, resolución por suma y después por multiplicación, ejemplos 3 × 2 y 5 × 4 (primero el número que se suma y después las veces), datos de los factores en dos líneas, reto de 100 cofres con 2 monedas cada uno, seguido de su resolución en un paso independiente (2 × 100 = 200, etiquetas de monedas por cofre y cofres, sin suma ni imagen), tabla del 5 del 0 al 10 en dos columnas verticales y objetivo final de aprender las tablas del 0 al 10 en un paso independiente con descripción y mensaje destacado arriba, con letra más grande. Descripciones centradas, bloque de texto de altura común para que los dibujos comiencen siempre a la misma altura, cuatro cofres compactos en una fila en el segundo ejemplo y altura común adaptada al ancho de pantalla. Botones Anterior/Siguiente con posición estable entre pasos y acceso final a Tablas o Trucos en una misma fila, con idéntica altura.
- **📖 Tablas:** repaso de las tablas del 0 al 10.
- **💪 Entrenamiento libre:** multiplicaciones sin límite de tiempo, aciertos, fallos y nota de 0 a 10 con un decimal (10 × aciertos / respuestas).
- **💪 Entrenamientos:** Básico, Avanzado y Libre. Todas las modalidades incluyen un botón Entrenamientos para volver al selector sin pasar por el menú principal. El Básico empieza eligiendo una tabla del 1 al 10, con tres bloques seleccionables: ×1 a ×5, ×6 a ×10 y Prueba (tabla completa). Los bloques cortos tienen tres fases: Memorizar (tabla visible), Recordar (destapa resultados al responder) y Practicar (tabla con resultados ocultos y preguntas en orden aleatorio sin repeticiones). Un fallo muestra inmediatamente la respuesta correcta en la tabla y el aviso con Reintentar bloque, sin quitar la operación ni la tabla. No hay ayuda en los bloques cortos. La Prueba repasa del ×1 al ×10 en orden y admite un fallo y una ayuda independientes; la ayuda aparece tras 4 segundos y solo se puede usar una vez. El segundo fallo obliga a reintentar. Al superar un bloque corto se muestra la celebración y el siguiente bloque pendiente comienza automáticamente tras 5 segundos (también se puede pulsar Siguiente). Al superar la Prueba se muestra la enhorabuena y se puede repetir o pasar al Avanzado con la misma tabla preseleccionada. El progreso del Básico solo vive en la sesión actual.
- **⚡ Entrenamiento Avanzado:** elige una tabla y responde las 30 operaciones en tres vueltas de diez, cada una con los factores del 1 al 10 en orden aleatorio sin repeticiones. Dispones de 120 segundos en total y puedes cometer hasta dos fallos; el tercero o agotar el tiempo termina el intento. Se muestran el reloj, los fallos y tres barras de progreso con aciertos en verde y fallos en rojo. No modifica Ranking, Records ni el backend.
- **🏆 Misiones de Tablas (prueba):** disponibles exclusivamente para el perfil de prueba (ID interno 1), junto a **Mi progreso**. De momento, las diez tablas comparten el minijuego La batalla de los monstruos. Para los demás jugadores ambas opciones permanecen deshabilitadas. Los minijuegos específicos de cada tabla y los desbloqueos progresivos siguen pendientes. Misión Especial mantiene sus accesos de Ranking y Mis récords.

### Misiones de Tablas — La batalla de los monstruos

- Elige una tabla del 1 al 10. Supera cinco rondas de 6, 7, 8, 9 y 10 enemigos (40 enemigos de diez especies distintas). Empiezas con cinco vidas; al derrotar todo un grupo, incluido cada jefe que combate solo, recuperas una vida hasta un máximo de cinco.
- La vista de ejército muestra solo los grupos de esbirros de la ronda actual y la silueta de su jefe. Se ocultan las rondas futuras, incluso sus siluetas; el marcador muestra solo jefes ya derrotados. Al pulsar Empezar ronda empieza el combate. Al superar una ronda hay una pausa automática de tres segundos y aparece la siguiente formación. No hay ataques en la vista previa ni en la pausa.
- Todos los enemigos vivos de un grupo tienen su propio intervalo de ataque desde que aparecen. El objetivo es siempre el primer enemigo vivo, marcado en amarillo; pasa automáticamente al siguiente. No hay que pulsar sobre los enemigos. El siguiente grupo y el jefe aparecen solo tras eliminar el grupo actual.

| Ronda | Monstruos totales | Grupos (incluido el jefe) | Aciertos de la ronda | Aciertos acumulados | Nivel |
| --- | ---: | --- | ---: | ---: | --- |
| 1 | 6 | 1 + 1 + 1 + 1 + 1 + jefe | 13 | 13 | Aprendiz |
| 2 | 7 | 2 + 1 + 2 + 1 + jefe | 12 | 25 | Guardián |
| 3 | 8 | 2 + 2 + 3 + jefe | 11 | 36 | Héroe |
| 4 | 9 | 2 + 3 + 3 + jefe | 15 | 51 | Maestro |
| 5 | 10 | 2 + 3 + 4 + jefe | 18 | 69 | Leyenda |

- Para vencer al dragón necesitas 69 aciertos: seis vueltas completas de los factores del 1 al 10 y una séptima de nueve, en orden aleatorio. Los gusanos y arañas individuales necesitan dos aciertos; el escorpión individual y el primer jefe necesitan tres. Cada fallo se vuelve a preguntar más adelante y consume tiempo de respuesta, sin restar una vida directamente. La duración registrada mide el tiempo activo del combate, sin las pausas ni los cambios de grupo.
- A partir de Héroe se considera dominada la tabla; será el requisito para desbloquear la siguiente. En el perfil experimental todas siguen disponibles para probarlas. La puntuación interna de esta prueba coincide con los aciertos; no modifica la fórmula ni el ranking de Misión Especial. Los intervalos de ataque y resistencias se configuran en monster-engine.js.
- Al acabar una batalla se sortea una medalla de manera uniforme entre las especies distintas derrotadas, incluso si ya se posee, con independencia de cuántas veces aparezcan. Una repetida se muestra con «¡Ya tienes esta medalla!» y no modifica la colección. Hay diez diseños originales sin número, con fondo transparente, y tres espacios por tabla. Si ya tienes tres y la nueva es distinta, elige cuál sustituir o conserva las que tienes. Si hay una elección pendiente, se muestra para resolverla antes de incorporar otra. El backend confirma el estado real de la recompensa. Mi progreso se actualiza al entrar y al recuperar conexión.
- Las nuevas partidas se registran con missionVersion: 5; no se borran registros ni medallas anteriores. Las marcas de las versiones 1–3 se muestran sobre 40; las de la versión 4, sobre 60; las nuevas, sobre 69. El backend sigue conservando la mayor puntuación absoluta.
- El progreso y las medallas se guardan por jugador y tabla mediante la ampliación **API de Misiones de Tablas v1**, preparada e instalada por separado. Los registros pendientes conservan la fecha real de fin; al recuperar conexión se reenvían con el mismo identificador para evitar duplicados. Esta restricción experimental es de interfaz, no una regla adicional de autorización del servidor.

**Importante:** esta publicación no modifica `backend/Codigo.gs` del repositorio ni sustituye la ampliación de Apps Script entregada aparte. No reinstales la copia anterior del backend sobre una instalación que ya tenga Misiones de Tablas. Si no está instalada esta ampliación, la misión puede jugarse, pero su progreso quedará pendiente de confirmación; deben existir las hojas `MisionesTablas` y `PartidasTablas` y `?action=health` debe indicar `tableMissionApiVersion: 1`.
- **🚀 Misión Especial:** consigue puntos y títulos resolviendo multiplicaciones contrarreloj.

El objetivo es «Dalo todo en 90 segundos». La descripción de la misión está centrada. La misión dura **90 segundos** y comienza con una cuenta atrás de 3 segundos que no consume tiempo de juego. El reloj muestra segundos restantes (90 s a 0 s). Se muestran puntos y aciertos; al finalizar aparecen el título, la barra de niveles, los nuevos récords y puestos agrupados en filas centradas y la tabla detallada de marcas y puestos. Entrenamiento sigue sin límite de tiempo.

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

Los títulos **no dependen de la puntuación**: se mantienen vinculados al número de aciertos de cada misión.

| Título | Color | Umbral (90 s) |
| --- | --- | ---: |
| 📖 Aprendiz | Gris pizarra | 0 |
| 🛡️ Guardián | Verde petróleo | 12 |
| 🦸 Héroe | Índigo | 18 |
| 🧙 Maestro | Magenta | 24 |
| 🌟 Leyenda | Dorado | 28 |

El resultado indica «TU NIVEL ES» seguido del icono y nombre del nivel logrado. La barra final muestra los nombres e iconos centrados, con la flecha dentro del rango logrado. No muestra los límites numéricos entre títulos.

## 👤 Jugadores

- La cabecera común muestra nombre, ID y grupo del jugador actual. El botón **Cambiar jugador** abre **Elegir jugador**: el directorio precargado y los jugadores guardados en local se muestran de inmediato; se refrescan silenciosamente si han pasado al menos 60 segundos. En el panel descriptivo aparecen **Editar jugador** (solo con un perfil identificado y completo) y **Crear jugador**. **Menú** permanece a la derecha de la cabecera cuando procede.
- **Jugadores conocidos** aparecen primero (el actual en primer lugar y el resto A-Z); se reconocen por el candado abierto. Los **Otros jugadores** aparecen ordenados A-Z, con un buscador que no distingue tildes ni mayúsculas. Las listas muestran dos jugadores conocidos y cinco otros jugadores como máximo antes de hacer scroll, con una barra visible siempre que no quepan todos, incluso en Safari. La altura se ajusta a las filas reales. Las clases aparecen alineadas junto al candado; si el jugador no tiene grupo, aparece Sin grupo. El apartado permanece visible aunque no haya jugadores guardados, con un mensaje informativo. La cruz junto a cada jugador conocido permite quitar su sesión de este navegador tras confirmar: el jugador vuelve a Otros jugadores y necesitará identificarse con su ID para entrar. Si era el actual, se limpia la selección. No se elimina su cuenta, sus récords ni su cola de misiones pendientes. La cruz no se ofrece desde una sesión bloqueada.
- **Crear jugador** abre una pantalla propia: nombre o alias de 2 a 30 caracteres, grupo e ID del 0 al 99. El ID permite entrar y recuperar los récords desde otros dispositivos y puede consultarse en la tarjeta del jugador, arriba del todo, en una sesión iniciada. Se recomienda un número fácil de recordar, como el día del cumpleaños. La ayuda del ID se muestra junto a su campo en el alta, identificación, asignación y edición. Se muestra con dos cifras (por ejemplo, 07); se admite escribir 7 o 07.
- El nombre es único, ignorando mayúsculas/minúsculas y espacios redundantes, incluso entre jugadores inactivos. Distintos jugadores pueden elegir el mismo ID.
- Si un perfil existente aún no tiene ID en Sheets, cuando se selecciona se pide elegirlo. Si ya tiene un código, un navegador nuevo deberá introducirlo. Para los jugadores con un código provisional que nunca han accedido, el administrador debe dejar vacía su celda `ID_ACCESO` antes de que elijan uno por primera vez.
- Al abrir el juego con un perfil local completo se accede inmediatamente al menú y se precarga el directorio de jugadores en segundo plano, sin validar la sesión ni bloquear ninguna pantalla. Cambiar a otro jugador conocido tampoco requiere identificación ni una consulta de sesión. El selector reutiliza la lista reciente y comparte cualquier petición pendiente; el mensaje Cargando… aparece únicamente si todavía no hay datos para Otros jugadores. El primer acceso y los perfiles incompletos de versiones anteriores pueden necesitar esperar a Google Sheets. La intro conserva su animación y muestra un escudo de multiplicaciones (WebP optimizado) mientras se recuperan estos datos. El mismo escudo flanquea el título común. Los nombres y grupos se sincronizan con el directorio; el ID privado se actualiza al identificar o editar el perfil. La API sigue verificando la sesión al consultar récords, guardar puntuaciones o modificar el perfil.
- El histórico de Mis récords se precarga en segundo plano al entrar en el menú, con una caché en memoria por jugador, sesión y periodo de 60 segundos. Los otros periodos se consultan al seleccionarlos. Las peticiones idénticas se comparten y una misión confirmada invalida solo los récords del jugador correspondiente y actualiza su histórico. Si aún no hay datos se muestra Cargando récords… sin bloquear la navegación.
- **Editar** conserva el ID interno y la fecha de creación, permite cambiar el nombre, el código y la clase, y mantiene todos los récords. Los dispositivos autorizados conservan su sesión aunque cambie el número de acceso; los nuevos utilizan el código vigente.
- Si se borran todas las sesiones y el jugador olvida su ID, puede crear otro perfil con un alias diferente. Comenzará con récords nuevos, sin borrar ni transferir los anteriores.
- El listado público contiene el alias y la clase, no el código de acceso ni la fecha de creación. En Sheets, `Jugadores` conserva el ID interno único y permanente (`ID`), alias, estado, fecha de creación, `ID_ACCESO` y `GRUPO`. No se debe cambiar el ID interno de un jugador existente. El backend reserva una sola vez los huecos actuales de numeración que no tengan perfiles (incluidos inactivos) ni referencias en las hojas activas; los consume de menor a mayor y después continúa desde LAST_PLAYER_ID. Los ID reciclados reciben sesiones v3 de identidad nueva, incompatibles con sesiones antiguas de un jugador eliminado. El ID 1 queda reservado para la cuenta de prueba. No rellenar huecos manualmente.

## Grupos

Cada jugador debe elegir un único grupo entre **Ninguno, Clase 2ºA, Clase 2ºB, Clase 2ºC y Clase 2ºD**. El campo se guarda en la columna F (`GRUPO`) de la pestaña `Jugadores`.

- Los nuevos jugadores deben elegir un grupo al crear su perfil. No hay un grupo preseleccionado.
- Si el campo GRUPO está vacío, el jugador elige su grupo antes de acceder al menú, incluso si ha recuperado una sesión antigua o ya tenía una sesión guardada en el dispositivo. La selección se guarda en Sheets y no se solicita de nuevo mientras tenga un grupo válido.
- **Ninguno** es una elección válida, distinta de una celda vacía. La interfaz muestra «Sin grupo» únicamente cuando el valor es Ninguno; si está vacío, no muestra ninguna etiqueta. Los selectores muestran «Sin grupo» sin cambiar el valor almacenado. Si una versión anterior asignó Ninguno automáticamente y quieres que esos jugadores elijan, borra únicamente sus celdas de la columna F. No se modifican los IDs, las sesiones ni los récords.
- Identifícate como el jugador, abre **Cambiar jugador** y pulsa **Editar jugador** en el panel descriptivo. Selecciona la clase y guarda los cambios.
- El administrador también puede editar la columna F directamente en Sheets, utilizando los nombres de grupo exactos.
- Cambiar de grupo no modifica el ID interno, el código de acceso, los récords ni las puntuaciones. El jugador pasa a la clasificación histórica de su grupo actual, con sus mejores marcas ya existentes.
- La opción Ninguno no tiene clasificación de clase: el jugador sigue participando en el ranking global.

### Recuperar navegadores de una versión sin identificación

Al recargar el juego, si el navegador conserva la selección antigua del jugador (el ID interno en `{ "current": "ID interno" }`, o únicamente el nombre), se busca el perfil activo correspondiente y se recupera una sesión firmada. Para un nombre, la coincidencia es exacta tras normalizar espacios, mayúsculas y codificación Unicode; no se usa el buscador parcial ni se eliminan tildes para identificar a alguien.

| Datos locales | ID existente | Resultado |
| --- | --- | --- |
| Selección antigua de un jugador elegible | Sí | Recupera el ID vigente y guarda su propia sesión sin solicitarlo. |
| Selección antigua de un jugador elegible | No | Recupera la sesión y pide elegir el ID; lo guarda junto con los datos del perfil. |
| Sesión firmada válida | Sí | Acceso automático; actualiza los datos desde Sheets. |
| Sin selección antigua ni sesión válida | Sí | Solicita el código de acceso. |
| Sin selección antigua ni sesión válida | No | Solicita elegir el código por primera vez. |

Cada navegador antiguo se recupera de forma independiente, aunque el mismo jugador haya entrado antes desde otro. Iniciar sesión, cambiar el código o recuperar una sesión en otro dispositivo ya no consume ninguna autorización de migración. Tras recibir el token, el navegador actualiza su almacenamiento local al formato moderno. Las sesiones firmadas v1 también se actualizan automáticamente a v2 si la firma es válida (si el código había cambiado, es posible validar con el código que ya estaba guardado localmente; si falta, puede ser necesario identificarse una vez).

La compatibilidad con selecciones antiguas se limita a los perfiles que ya existan en la primera consulta de jugadores u operación de esta revisión: se guarda el mayor ID interno existente, no permisos individuales por jugador ni registros de inicio de sesión. Los perfiles creados después requieren su código en dispositivos nuevos. Si falta un ID o un grupo, se solicita configurarlo antes de jugar. Una instalación nueva empieza sin perfiles antiguos elegibles.

**Limitación de seguridad:** antes de la identificación, la selección local no era una credencial; el servidor no puede demostrar que una solicitud de recuperación realmente procede de un navegador antiguo. Por eso un tercero que manipule el almacenamiento o invoque directamente la API podría recuperar un perfil elegible sin conocer su código mientras la compatibilidad esté abierta. Cuando los navegadores antiguos estén actualizados, el administrador puede ejecutar `cerrarMigracionLegada` para cerrar esta excepción sin afectar a los tokens ya guardados. `habilitarMigracionLegada` vuelve a abrirla para los mismos perfiles existentes; no amplía el conjunto a nuevas cuentas. No hay un límite de recuperaciones por jugador ni una fecha de caducidad automática. La interfaz normal siempre exige identificación en navegadores sin información local.

## Revisión temporal de cuentas

La lista de identificadores internos en `js/config.js` permite restringir temporalmente un perfil sin borrar ni modificar sus registros. El acceso muestra un aviso y solo permite cambiar a jugadores ya guardados en ese navegador; no se ofrecen altas, identificaciones nuevas ni edición. Los envíos pendientes del perfil restringido se conservan hasta levantar la restricción. Retirar el identificador al finalizar la revisión o antes de reutilizarlo. Los avisos temporizados pueden reconocerse una sola vez por navegador: durante 10 segundos el botón de desbloqueo permanece oculto, sin contador. Al pulsarlo se guarda el reconocimiento local y se vuelve al flujo normal. Si se abandona la pantalla antes de desbloquear, el aviso sigue pendiente; borrar los datos del sitio o usar otro navegador permite que vuelva a aparecer.

Esta medida se aplica en el cliente, no es un sistema automático de detección ni un bloqueo de la API. Una versión antigua, manipulación del cliente o un navegador sin la sesión guardada pueden eludir parte de la restricción. Para imponerla en cualquier cliente sería necesario modificar el backend.

## ⭐ Mis récords

Una marca por periodo de competición (histórico, mes, semana y día). Se muestran los puntos, los aciertos, el número de tablas y la fecha y hora originales de la misión, sin etiqueta de duración anterior. Queda pendiente ampliar la API para mostrar las tablas concretas seleccionadas. Se conserva la duración real en Sheets. La mejor marca de 60 o 90 segundos cuenta para el récord y el ranking; las marcas anteriores de 60 s permanecen hasta que se superen. Los récords de 180 y 300 segundos permanecen en Records según la caducidad habitual, pero no se mezclan en la nueva competición.

## 🥇 Ranking

Top 20 por periodo, sin selector de duración, con título fijo «🥇 Ranking», descripción breve y filtro centrado en la misma fila que Actualizar. Se muestran las primeras siete filas y la cabecera permanece fija al desplazarse verticalmente; una única barra persistente dentro del marco de la tabla, que empieza debajo de la cabecera fija e indica la posición en el cuerpo desplazable. La altura se adapta a las filas reales y se conserva el desplazamiento horizontal cuando es necesario. El filtro sigue el orden Histórico, Grupo (solo el propio), Mes, Semana y Día, con fechas en las propias opciones: Mes - Diciembre, Semana - 53 y Día - 29 dic 2026, por ejemplo. Una sola consulta devuelve todos los rankings y la clase; se reutiliza la respuesta durante 60 segundos, se invalida al confirmar una misión o cambiar el periodo de calendario, y Actualizar permite refrescarla.

Los puntos se ordenan de mayor a menor, los fallos de menor a mayor y la fecha anterior primero en caso de empate. Cada jugador ocupa como máximo una posición por periodo. Los periodos usan Europe/Madrid y semanas ISO 8601. Las marcas caducadas se eliminan al consultar o guardar, no mediante una tarea programada.

El ranking se reconstruye desde Records: excluye perfiles inactivos y la cuenta de prueba identificada por ID interno 1 (usuario_prueba), cuyos récords personales sí se guardan. En el resultado de cada misión de prueba se simula la posición que habría ocupado la partida actual, incluso si ya tenía una marca personal mejor; no se altera ninguna clasificación real.

La clase es un histórico independiente entre los jugadores activos de la misma clase. No se crean hojas duplicadas. El resultado devuelve todos los puestos actuales y las mejoras, incluida la clase, si procede. La celebración agrupa los nuevos récords por puntos y los nuevos puestos por posición, en filas centradas, con fondo de color únicamente en los valores y los periodos a su lado. La cuenta de prueba muestra una nota de simulación.

## Sincronización de misiones sin conexión

Una misión finalizada se guarda antes del envío en localStorage, separada por su identificador de envío, con el jugador, su credencial y la fecha de fin. Si no puede confirmarse, el registro permanece pendiente y el juego reintenta al recuperar la conexión, al volver a abrir el menú, al regresar a la pestaña y cada 30 segundos si está visible. Reintentar guardado también sirve. No se atribuye una misión de un antiguo ID reciclado a su nuevo dueño.

La API conserva la fecha de juego y solo incluye la misión en los periodos que sigan vigentes al sincronizar. Una misión atrasada puede mejorar el histórico; no modifica el día del envío si se jugó otro día. La fecha es proporcionada por el dispositivo y se valida contra el reloj del servidor. Los envíos usan acuses temporales y una fecha estable; repetir un envío no duplica puntuaciones ni filas de mejores marcas. Mientras no haya confirmación se informa de que la misión está pendiente, no se proclaman puestos nuevos.

Si el juego está cerrado, se sincroniza al volver a abrirlo con conexión. No se garantiza abrir la aplicación por primera vez sin red (no hay service worker). Si el navegador impide guardar localmente, la cola temporal permanece solo en memoria y se avisa de que no se debe cerrar el juego. Borrar los datos del sitio antes de sincronizar elimina las partidas pendientes.

## Navegación móvil

La caja principal tiene las cuatro esquinas redondeadas, también durante las partidas. La intro mantiene su presentación a pantalla completa. La interfaz intenta evitar la recarga accidental mediante el gesto de arrastrar hacia abajo al llegar al borde superior, sin bloquear el desplazamiento normal de la página y de las listas. Se usa CSS y una protección táctil que deja disponibles el zoom y los gestos laterales. El comportamiento depende del navegador. Las cajas descriptivas comparten una altura mínima de 80 px y una separación breve entre título y descripción (19 px y 14 px respectivamente), creciendo cuando necesitan más espacio. Tablas sigue este mismo formato; la partida conserva sus ajustes compactos según el espacio disponible. Los botones de acción de cada pantalla tienen una altura común; la partida reduce sus controles cuando falta espacio con el teclado.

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
js/scroll-ui.js        Barras visibles de desplazamiento y límites de filas
js/tables.js           Tablas y generación aleatoria
js/learning.js         Lección visual interactiva
js/tricks.js           Trucos por tabla y navegación desde Aprendizaje y Básico
js/game.js             Motor compartido
js/practice.js         Configuración de entrenamiento
js/basic-training.js   Entrenamiento guiado por fases, ayuda y repaso
css/basic-training.css Estilos del Entrenamiento Básico
js/advanced-training.js Entrenamiento por vueltas y contrarreloj
css/advanced-training.css Estilos del Entrenamiento Avanzado
js/monster-engine.js   Motor del combate experimental
js/monster-mission.js  Pantallas, progreso y colecciones de Misiones de Tablas
js/table-mission-pending.js Cola de partidas pendientes de Misiones de Tablas
css/monster-mission.css Estilos de combate y colección
assets/monsters.webp   Ilustraciones originales de los diez monstruos
assets/monster-medals.webp Ilustraciones originales de las diez medallas
js/competition.js      Temporización de misión
js/titles.js           Títulos, colores, iconos y escala gráfica
js/players.js          Listas, búsqueda, identificación, alta y edición de jugadores
js/storage.js          Sesiones recordadas y último jugador seleccionado
js/periods.js          Periodos y fechas
js/records.js          Récords personales
js/ranking.js          Ranking, celebraciones y sincronización
js/pending.js          Cola persistente de misiones pendientes
js/api.js              Comunicación HTTP y recuperación de confirmaciones
backend/Codigo.gs      Backend de Apps Script
```

## Base de datos

El backend utiliza exclusivamente las hojas definitivas:

| Hoja | Finalidad |
| --- | --- |
| `Jugadores` | Identidad, estado, fecha de alta, ID y grupo. |
| `Records` | Mejores marcas personales por duración y periodo; fuente de datos del ranking. |
| `Ranking` | Top 20 global por periodo, combinando las mejores marcas de 60 y 90 s. |

La ampliación de Misiones de Tablas entregada por separado incorpora también `MisionesTablas` (mejor marca y colección por tabla) y `PartidasTablas` (histórico). No afecta a las tres hojas anteriores.

Las migraciones de nombres y columnas de hojas anteriores ya no forman parte del backend. La API valida los encabezados de las hojas existentes y no utiliza archivos históricos como datos activos.

**Criterio para futuras ampliaciones:** si una actualización necesita sustituir una hoja, primero renombrar la existente como copia histórica (por ejemplo `Ranking_backup_20270115`) y después crear la nueva con el nombre canónico `Ranking` o `Records`. No versionar las hojas de trabajo activas. Conservar los datos cuando sean compatibles y no eliminar copias históricas sin autorización.

### Funciones administrativas

| Función | Cuándo usarla |
| --- | --- |
| `setup()` | Instalación desde cero de las tres hojas con su estructura actual. No es necesario ejecutarla al actualizar. |
| `recalcularPuntuaciones()` | Recalcular las marcas vigentes y reconstruir el ranking de forma manual. |
| `cerrarMigracionLegada()` | Cerrar la recuperación excepcional de las selecciones antiguas, sin revocar las sesiones firmadas. |
| `habilitarMigracionLegada()` | Reabrir la recuperación excepcional para los mismos perfiles elegibles. |

Los códigos de acceso o grupos pendientes en una fila existente se pueden completar desde el juego. No se necesitan funciones para preparar sus columnas. Las sesiones firmadas antiguas se recuperan automáticamente; las recuperaciones excepcionales de selecciones antiguas pueden repetirse en distintos navegadores para los perfiles elegibles (véase Jugadores).

### Actualizar una instalación existente

1. Comprueba que existen `Jugadores`, `Ranking` y `Records` con los encabezados actuales.
2. Haz una copia de seguridad de Google Sheets.
3. En Extensiones → Apps Script, sustituye el código completo por `backend/Codigo.gs` y guarda.
4. En Implementar → Gestionar implementaciones, edita la implementación web actual, selecciona **Nueva versión** y publica manteniendo su URL.
5. Ejecuta opcionalmente recalcularPuntuaciones() para reconstruir Ranking sin la cuenta de prueba, o espera a la primera consulta de ranking. Recarga el juego y comprueba la lista de jugadores, los récords y el ranking.

No es necesario ejecutar setup() ni crear o renombrar pestañas. Se conservan las sesiones existentes y los récords; la columna DURACION permanece. El backend devuelve missionVersion: 1 y duration: 90. Hasta desplegarlo, las misiones nuevas permanecen pendientes en el navegador. El sistema de puntuación sigue siendo v3.

La consulta `?action=health` indica `scoreVersion: 3`, `receiptVersion: 1`, `authVersion: 1`, `groupsVersion: 1`, `accessVersion: 2`, `sessionVersion: 3` (sesiones v2 existentes y v3 para ID reciclados) y `profileVersion: 1` y `legacyMigrationVersion: 4` (recuperación por navegador). Si falla el guardado de una misión, comprueba el motivo que aparece en el juego y el registro de ejecuciones de Apps Script.

### Instalación desde cero

En una hoja nueva, ejecuta `setup` desde Apps Script y publica como aplicación web ejecutada por su propietario, con acceso para los jugadores. Configura la URL de la implementación en `js/config.js`. Los jugadores pueden darse de alta desde el juego, o crearse manualmente en la pestaña `Jugadores`:

| ID | NOMBRE | ACTIVO | FECHA_CREACION | ID_ACCESO | GRUPO |
| ---: | --- | --- | --- | ---: | --- |
| 1 | usuario_prueba | TRUE | | 07 | Clase 2ºA |
| 2 | Jugador 2 | TRUE | | 24 | Ninguno |

Encabezados de `Ranking` y `Records` (en este orden): `ID_JUGADOR`, `NOMBRE`, `FECHA_HORA`, `DURACION`, `NUM_TABLAS`, `TABLAS`, `ACIERTOS`, `FALLOS`, `PERIODO`, `CLAVE_PERIODO`, `PUNTOS`.

Para probar localmente ejecuta `python -m http.server 8000` desde la carpeta y abre `http://localhost:8000/`. No uses `file://` con los módulos ES.

## Privacidad y limitaciones

- El ID tiene solo 100 valores posibles. Es una identificación sencilla para evitar confusiones entre niños, **no una contraseña segura**. No utilizarlo para proteger información sensible.
- El servidor limita a cinco intentos fallidos por jugador y bloquea otros intentos durante cinco minutos. Un perfil existente sin ID aún no está protegido: la primera persona que seleccione ese perfil puede elegir su código. Si no deseas permitirlo, asigna el código desde Google Sheets antes de compartir el juego. Emite una sesión firmada al identificar al jugador; las consultas de récord personal, la edición de perfiles, los cambios de grupo y los envíos de resultados requieren esa sesión. Las sesiones v2 están vinculadas al ID interno y las v3 a la identidad del hueco reutilizado: cambiar el código de acceso no revoca los dispositivos autorizados. Los perfiles inactivos no pueden utilizar sus sesiones mientras sigan inactivos.
- La lista de alias y grupos activos y los rankings son públicos; el ID y la fecha de alta no se facilitan en esas consultas. El administrador puede ver el código en Google Sheets. Conviene utilizar alias, especialmente para menores, y restringir el acceso de terceros a la hoja.
- Un dispositivo compartido permite acceder sin código a cualquier jugador ya registrado en él. `localStorage` conserva la última selección y las sesiones (incluido el ID que se muestra en la cabecera) de los jugadores identificados en ese navegador. Si solo falta el ID en local pero se conserva la sesión firmada, el servidor devuelve el ID y se restaura. Al borrar todas las sesiones o utilizar un navegador nuevo, hay que introducir el ID vigente. Si se ha olvidado, se puede crear un perfil diferente sin recuperar los récords del anterior. Una selección local de versiones anteriores sin sesión firmada no demuestra identidad; la recuperación automática es una excepción de compatibilidad para los perfiles elegibles. Puede cerrarse manualmente desde Apps Script. Los récords siguen en Google Sheets.
- No hay protección completa frente a altas masivas o aciertos manipulados desde un cliente modificado. El servidor recalcula los puntos, pero no verifica cada multiplicación.
- Se necesita conexión a Internet para cargar jugadores nuevos, identificarse en otro dispositivo y sincronizar resultados. Las misiones sin confirmar se guardan localmente según la sección Sincronización de misiones sin conexión.

## Licencia

Consulta el archivo `LICENSE` del repositorio, si existe.

### Versión de recursos

`20270102.5` para los módulos JavaScript y los estilos. Si se modifica un módulo, actualizar conjuntamente su referencia y las importaciones internas correspondientes.
