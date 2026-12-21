# 🧮 Multiplicaciones

Juego educativo para aprender y practicar las tablas de multiplicar, mejorar el cálculo mental y competir con otros jugadores.

**[🎮 Jugar online](https://yitandos.github.io/Multiplicaciones/)**

## Modalidades

- **📖 Consultar tablas:** repaso de las tablas del 0 al 10.
- **🧠 Entrenamiento:** multiplicaciones sin límite de tiempo, aciertos, fallos y nota de 0 a 10 con un decimal (10 × aciertos / respuestas).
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

- Selección de jugadores activos de una lista centralizada en Google Sheets, ordenada alfabéticamente.
- Alta de nuevos jugadores desde la pantalla de selección mediante un nombre o alias de 2 a 30 caracteres.
- El servidor asigna un ID numérico único y permanente y la fecha y hora de creación.
- No se permiten nombres duplicados (ignorando mayúsculas/minúsculas y espacios redundantes), incluidos los de jugadores inactivos.
- La fecha de creación se conserva en Google Sheets, pero no se muestra en la pantalla de selección. Para jugadores antiguos queda vacía si no se conocía.
- El nombre y el botón Cambiar están en la cabecera. El último jugador elegido se recuerda mediante `localStorage`.
- El administrador puede cambiar el nombre o desactivar al jugador en la hoja `Jugadores`. No debe reutilizar IDs. Al indicar `ACTIVO = FALSE`, el jugador desaparece de la selección y del ranking; se conservan sus récords vigentes y vuelve a competir con ellos al reactivarse.

## ⭐ Récords personales

Tarjetas por duración (1, 3 y 5 minutos) con puntos y número de tablas, sin título. Los récords diarios, semanales, mensuales e históricos se almacenan en `Records_v2` por ID de jugador; se sincronizan entre dispositivos. Cada jugador conserva hasta 12 marcas, independientemente de si entra en el Top 20. Al terminar una misión se muestran los puntos de la mejor marca y el puesto actual en cada periodo, aunque esa misión no haya superado el récord. Se destaca un nuevo récord o un nuevo puesto cuando corresponde; si no está clasificado, se muestra Fuera del Top 20.

## 🥇 Ranking global

Top 20 independiente por duración y periodo.

| Periodo | Formato de ejemplo | Caducidad |
| --- | --- | --- |
| Diario | 21 de diciembre del 2026 | Cada día a medianoche |
| Semanal | Semana 52 | Cada lunes a medianoche |
| Mensual | Diciembre | Primer día de cada mes |
| Histórico | Todos los tiempos | Sin caducidad automática |

Los periodos usan `Europe/Madrid` y la numeración semanal ISO 8601.

### Clasificación

1. Mayor puntuación.
2. Menor número de fallos, en caso de empate.
3. Fecha y hora más antigua, si persiste el empate.

El mismo criterio se aplica a los récords personales. La bonificación aumenta con el número de tablas, aunque el valor medio de la selección también influye en la puntuación final. Cada jugador puede ocupar una única posición por duración y periodo. Una marca mejor sustituye a la anterior. Todas las misiones finalizadas optan a los cuatro periodos.

Se conservan hasta 240 registros activos en `Ranking_v2`, que se reconstruye desde los récords personales de los jugadores activos en cada consulta de ranking o envío de una misión. Los jugadores inactivos no ocupan puestos del Top 20: sus récords siguen guardados en `Records_v2` (con la caducidad habitual de los periodos temporales). Los periodos caducados se eliminan al consultar o enviar resultados, no mediante una tarea programada.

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
js/players.js          Selección y alta de jugadores
js/storage.js          Último jugador seleccionado
js/periods.js          Periodos y fechas
js/records.js          Récords personales
js/ranking.js          Ranking global
js/api.js              Comunicación HTTP y recuperación de confirmaciones
backend/Codigo.gs      Backend de Apps Script
```

## Actualizar desde la versión de puntuación v2

Si ya tienes las pestañas `Ranking_v2` y `Records_v2`, no necesitas ejecutar `setup` de nuevo. Sustituye el código de Apps Script, guarda, publica una nueva versión de la implementación existente y sube los archivos del frontend a GitHub. Se conservan los mismos jugadores, IDs, hojas, fechas, aciertos, fallos y tablas de las marcas vigentes.

La versión 3 cambia la dificultad de las tablas 3, 4 y 5. El servidor recalcula la columna `PUNTOS` de las marcas guardadas a partir de sus tablas y aciertos; reconstruye el ranking con la nueva escala. Es posible ejecutar `recalcularPuntuaciones` manualmente desde Apps Script para actualizar ambas hojas de inmediato. No es obligatorio: las consultas y las nuevas misiones aplican la escala automáticamente. Es recomendable realizar una copia de seguridad de la hoja antes de la actualización.

Como solo se conserva la mejor marca de cada jugador, duración y periodo, no se puede recuperar una partida descartada que hubiese pasado a ser mejor bajo la nueva escala. El versionado impide guardar resultados de clientes que todavía usan la escala v2.

La acción `?action=health` debe devolver `scoreVersion: 3` y `receiptVersion: 1`. Si falla la confirmación de una misión, comprueba el motivo que aparece en el juego y las ejecuciones de Apps Script. No se debe interpretar una respuesta opaca de red como un guardado confirmado.

## Actualizar desde la versión anterior al sistema de puntos

**Importante: el nuevo sistema de puntuación no es compatible con los rankings antiguos.** La actualización conserva las pestañas anteriores `Ranking` y `Records`, pero las nuevas puntuaciones comienzan desde cero en `Ranking_v2` y `Records_v2`. No se elimina ni se migra el histórico anterior. Se mantiene la pestaña `Jugadores` y todos sus IDs.

1. Abre tu Google Sheets existente → Extensiones → Apps Script.
2. Sustituye el código del backend por `backend/Codigo.gs` completo.
3. Guarda y ejecuta la función `setup` **una vez**. Autoriza los permisos si se solicitan. Se añade la columna `FECHA_CREACION` a `Jugadores` y se crean las dos pestañas nuevas.
4. En Implementar → Gestionar implementaciones, edita la implementación web existente, selecciona **Nueva versión** y pulsa Implementar. Mantén su URL actual.
5. Sube el frontend actualizado a GitHub conservando las carpetas y espera a que termine el despliegue de Pages. La entrada es `index.html`, que redirige a `main.html`.
6. Recarga el juego en Safari. Comprueba la lista de jugadores, crea un alias de prueba y finaliza una misión para verificar puntos, récord y ranking.

El backend rechaza resultados de clientes que todavía utilizan el sistema anterior. Si el juego muestra un aviso de API desactualizada, verifica que publicaste la nueva versión de Apps Script y que GitHub Pages terminó el despliegue.

### Instalación desde cero

En una hoja nueva, ejecuta `setup` desde Apps Script y publica como aplicación web ejecutada por su propietario, con acceso para los jugadores. Configura la URL de la implementación en `js/config.js`. Los jugadores pueden darse de alta desde el juego, o crearse manualmente en la pestaña `Jugadores`:

| ID | NOMBRE | ACTIVO | FECHA_CREACION |
| ---: | --- | --- | --- |
| 1 | Jugador 1 | TRUE | |
| 2 | Jugador 2 | TRUE | |

Para probar localmente ejecuta `python -m http.server 8000` desde la carpeta y abre `http://localhost:8000/`. No uses `file://` con los módulos ES.

## Privacidad y limitaciones

- La API no utiliza autenticación. Cualquier persona con acceso puede seleccionar jugadores activos, consultar sus marcas y crear nuevos alias. Usa alias, especialmente para menores; evita nombres completos y otros datos personales.
- No hay protección completa frente a suplantación, altas masivas o aciertos manipulados desde un cliente modificado. La validación y el cálculo de puntos en servidor no sustituyen a la autenticación.
- Los nombres, las fechas de alta de jugadores activos y los resultados clasificados son accesibles a través de la API.
- Se necesita conexión a Internet para cargar jugadores y guardar resultados. Si el navegador pierde la respuesta de guardado, el juego consulta el acuse por GET y, si falta, reenvía una vez la misma misión. El backend usa un ID de envío y un acuse temporal en caché para evitar duplicados. Si no puede confirmarse, el botón Reintentar guardado reutiliza el ID mientras se conserva la pantalla de resultado. No hay cola persistente de partidas.
- El almacenamiento local conserva exclusivamente el último ID de jugador seleccionado; los récords están en Google Sheets.

## Licencia

Consulta el archivo `LICENSE` del repositorio, si existe.

### Versión de recursos

`20261221.9` para los módulos JavaScript y estilos base; `20261221.10` para `css/responsive.css`. Si se modifica un módulo, actualizar conjuntamente su referencia y las importaciones internas correspondientes.
