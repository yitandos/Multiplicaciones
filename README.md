# 🧮 Multiplicaciones

Juego educativo interactivo para aprender y practicar las tablas de multiplicar del 0 al 10, mejorar el cálculo mental y competir con otros jugadores.

**[🎮 Jugar online](https://yitandos.github.io/Multiplicaciones/)**

## Modalidades de juego

- **📖 Consultar tablas:** visualizar las tablas del 0 al 10.
- **✏️ Práctica:** resolver multiplicaciones sin límite de tiempo, seleccionando las tablas que se desean practicar.
- **🏆 Competición:** conseguir el mayor número de aciertos antes de que termine el tiempo.

| Desafío | Duración |
| --- | ---: |
| Misión rápida | 1 minuto |
| Gran desafío | 3 minutos |
| Desafío épico | 5 minutos |

La competición comienza con una cuenta atrás de 3 segundos que no consume tiempo de juego. Durante la partida se muestran el tiempo restante, los aciertos y los fallos. Al finalizar se muestra el porcentaje de acierto, el título conseguido, una barra gráfica de niveles y los resultados personales y globales.

## 🏅 Títulos

Aciertos mínimos necesarios según la duración:

| Título | 1 min | 3 min | 5 min |
| --- | ---: | ---: | ---: |
| 🌱 Aprendiz | 0 | 0 | 0 |
| 🛡️ Guardián | 8 | 22 | 34 |
| 🦸 Héroe | 12 | 32 | 51 |
| ⚡ Superhéroe | 15 | 41 | 64 |
| 🌟 Leyenda | 18 | 49 | 76 |

Cada título dispone de un mensaje de celebración al finalizar la competición.

## 👤 Jugadores

- Selección de jugadores activos desde una lista centralizada en Google Sheets.
- Identificación mediante un ID numérico único y permanente, independiente del navegador y del nombre visible.
- Nombre del jugador y opción de cambiarlo disponibles en la cabecera de todas las pantallas.
- El último jugador seleccionado se recuerda mediante `localStorage`.
- No se permite crear jugadores desde el juego. La lista se administra desde Google Sheets.

Cambiar el nombre de un jugador manteniendo su ID conserva sus récords y su identidad en el ranking. No deben reutilizarse los IDs.

## ⭐ Récords personales

Tarjetas visuales independientes para las competiciones de 1, 3 y 5 minutos, con aciertos, fallos, número de tablas y título conseguido.

Se pueden consultar los récords diarios, semanales, mensuales e históricos. Se almacenan en la pestaña `Records` de Google Sheets por ID de jugador y se sincronizan entre dispositivos. Cada jugador conserva hasta 12 marcas, independientemente del Top 20. No se migran los récords locales anteriores.

## 🥇 Ranking global

Top 20 independiente por duración y periodo, compartido entre dispositivos.

| Periodo | Formato de ejemplo | Caducidad |
| --- | --- | --- |
| Diario | 20 de diciembre del 2026 | Cada día a medianoche |
| Semanal | Semana 51 | Cada lunes a medianoche |
| Mensual | Diciembre | Primer día de cada mes |
| Histórico | Todos los tiempos | Sin caducidad automática |

Los periodos utilizan la zona horaria `Europe/Madrid`. La numeración semanal sigue ISO 8601.

### Criterios de clasificación

1. Mayor número de tablas seleccionadas.
2. Mayor número de aciertos.
3. Menor número de fallos.
4. Fecha y hora más antigua en caso de empate.

**Cuantas más tablas se seleccionen, mayor prioridad tendrá el resultado en el ranking.** Este criterio tiene prioridad sobre los aciertos y también se aplica a los récords personales.

Cada jugador puede ocupar una única posición por duración y periodo. Una marca mejor sustituye a la anterior. Todas las competiciones finalizadas optan a los cuatro rankings.

El backend está diseñado para conservar hasta 240 registros activos (3 duraciones × 4 periodos × 20 posiciones). Los registros caducados se eliminan al consultar el ranking o enviar un resultado, no mediante una tarea programada. No se archivan las clasificaciones de periodos anteriores.

## Generación de preguntas y corrección

Las tablas seleccionadas se eligen aleatoriamente mediante `crypto.getRandomValues`, con las siguientes ponderaciones relativas:

| Tabla | Peso |
| --- | ---: |
| 0 | 0,25 |
| 1 y 10 | 0,5 |
| 2 a 9 | 1 |

El segundo factor se elige uniformemente entre 1 y 10. Las preguntas pueden repetirse.

La solución aparece en verde con un símbolo de acierto o en rojo con un símbolo de error. Se puede responder mediante el botón Comprobar o la tecla Enter.

| Modalidad | Avance tras acierto | Avance tras fallo |
| --- | ---: | ---: |
| Práctica | 1 s | 3 s |
| Competición | 150 ms | 650 ms |

## Arquitectura

| Componente | Tecnología |
| --- | --- |
| Interfaz y lógica | HTML5, CSS3 y JavaScript Vanilla |
| Alojamiento | GitHub Pages |
| Datos locales | Web Storage API (`localStorage`) |
| API | Google Apps Script |
| Datos globales | Google Sheets |

El frontend utiliza módulos ES nativos, con HTML, CSS y JavaScript separados. `main.html` es la página del juego; `index.html` redirige a ella para mantener la URL raíz de GitHub Pages. No requiere frameworks, librerías externas ni compilación.

La API utiliza HTTP GET para consultar jugadores y clasificaciones y HTTP POST para registrar resultados.

### Estructura del proyecto

```text
main.html              Página del juego
index.html             Entrada de GitHub Pages
css/                   Estilos y adaptación móvil
js/app.js              Inicialización
js/config.js           Configuración común
js/dom.js              Acceso al DOM
js/navigation.js       Navegación
js/tables.js           Tablas y generación aleatoria
js/game.js             Motor compartido
js/practice.js         Configuración de práctica
js/competition.js      Temporización de competición
js/titles.js           Títulos y escala gráfica
js/players.js          Gestión de jugadores
js/storage.js          Último jugador seleccionado (persistencia local)
js/periods.js          Periodos y fechas
js/records.js          Récords personales
js/ranking.js          Ranking global
js/api.js              Comunicación HTTP
backend/Codigo.gs      Backend existente
```

## Instalación y despliegue

### Frontend

Para probarlo localmente, ejecuta desde la carpeta del proyecto:

```bash
python -m http.server 8000
```

Abre `http://localhost:8000/main.html` (o `/`). Para publicar en GitHub Pages, configura la rama de publicación y sube todos los archivos y carpetas conservando su estructura. No abras el HTML mediante `file://`: los módulos requieren un servidor HTTP.

### Backend

1. Crea una hoja de Google Sheets y abre Extensiones → Apps Script.
2. Copia el contenido de `backend/Codigo.gs` y ejecuta la función `setup`.
3. Rellena la pestaña `Jugadores` con las columnas `ID`, `NOMBRE` y `ACTIVO`.
4. Implementa el script como aplicación web, ejecutada como propietario y accesible para los usuarios del juego.
5. Configura la URL de la implementación en la constante `API` de `js/config.js`.

Ejemplo de jugadores (nombres ficticios):

| ID | NOMBRE | ACTIVO |
| ---: | --- | --- |
| 1 | Jugador 1 | TRUE |
| 2 | Jugador 2 | TRUE |

Las pestañas `Ranking` y `Records` se crean con `setup`. No es necesario publicar la hoja de cálculo. Para actualizar una implementación existente conservando su URL, edítala y selecciona una nueva versión.

## Privacidad y limitaciones

- La API no utiliza autenticación: cualquier usuario con acceso al juego puede seleccionar un jugador activo. Utiliza alias, especialmente para menores, ya que los nombres activos y los resultados clasificados son accesibles a través de la API.
- La validación del servidor no garantiza protección completa frente a puntuaciones manipuladas.
- Se necesita conexión a Internet para cargar inicialmente los jugadores y consultar o publicar resultados globales.
- Si falla el envío de un resultado, no se puede confirmar su almacenamiento en Records ni Ranking. No hay cola local de reintentos.
- Los perfiles antiguos basados en UUID no se migran automáticamente al sistema de IDs numéricos.

## Licencia

Consulta el archivo `LICENSE` del repositorio, si existe. En ausencia de una licencia explícita, no se conceden permisos generales de reutilización o redistribución del código.

### Ajustes de interfaz

Cabecera con Cambiar y fila Reiniciar / Tablas / Menú durante las partidas. Práctica y competición utilizan controles y estadísticas de mayor tamaño. El ranking reserva espacio para tres cifras en aciertos y fallos, con desplazamiento horizontal si es necesario.

La lista de jugadores se ordena alfabéticamente (español). Cambiar y Menú comparten dimensiones; Menú está disponible en todas las pantallas salvo la selección de jugadores, que no incluye Volver.


### Recursos versionados
Versión de recursos: `20261221.2`. Al publicar cambios, actualizar el parámetro `v` en main.html y en todas las importaciones internas JS. Se conserva el backend y los datos.

### Actualización de interfaz 20261221.4
Entrenamiento y Misión Especial; resultado con iconos de rango, Héroe azul, flecha dentro del rango, avisos por periodo y botones uniformes. Sin cambios en el backend.

### Actualización 20261221.4

Botones Repetir Misión Especial y Configurar Misión Especial, fondo violeta para Superhéroe y posiciones sin punto (1º, 2º, etc.).

### Actualización 20261221.5
Resultados: separar periodos nuevos y existentes de récords y ranking. Cronómetro más compacto y evitar reenfocar la respuesta cuando ya tiene el foco. Sin cambios de backend.
