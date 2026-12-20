# 🧮 Multiplicaciones

Juego educativo interactivo para aprender, practicar y mejorar la agilidad mental con las tablas de multiplicar del 0 al 10.

## 🎮 Jugar online

**[Acceder al juego](https://yitandos.github.io/Multiplicaciones/)**

## Modalidades de juego

- **📖 Consultar tablas:** visualizar las tablas del 0 al 10.
- **✏️ Práctica:** resolver multiplicaciones sin límite de tiempo, seleccionando las tablas y recibiendo corrección inmediata.
- **🏆 Competición:** conseguir el mayor número de aciertos antes de que termine la cuenta atrás.

| Competición | Duración |
| --- | ---: |
| 🚀 Misión rápida | 1 minuto |
| ⚔️ Gran desafío | 3 minutos |
| 🔥 Desafío épico | 5 minutos |

Durante la competición se muestran el tiempo restante, los aciertos y los errores. Al finalizar se muestra el porcentaje de aciertos, el rango conseguido, una barra gráfica de resultados y el estado de los récords personales y globales.

Los rangos son Aprendiz, Guardián, Héroe, Superhéroe y Leyenda.

## 🥇 Ranking global

Clasificación compartida entre navegadores y dispositivos, con un Top 20 independiente para cada duración y periodo:

| Periodo | Reinicio |
| --- | --- |
| Diario | Cada día a medianoche |
| Semanal | Cada lunes a medianoche |
| Mensual | El primer día de cada mes |
| Histórico | Sin reinicio automático |

Los periodos se calculan según la zona horaria `Europe/Madrid`.

### Criterios de clasificación

1. Mayor número de tablas seleccionadas.
2. Mayor número de aciertos.
3. Menor número de fallos.
4. Fecha y hora más antigua en caso de empate.

Cada perfil puede ocupar una única posición por duración y periodo. Una marca mejor sustituye a la anterior. Todas las competiciones finalizadas optan a los cuatro rankings, aunque no superen el récord histórico personal.

El backend está diseñado para conservar hasta 240 registros activos (3 duraciones × 4 periodos × 20 posiciones), sin almacenar el historial completo de partidas. Los periodos caducados se depuran al consultar o actualizar la clasificación.

## 👤 Jugadores y récords personales

- Al acceder por primera vez se solicita un alias, sin crear una cuenta ni contraseña.
- El menú permite cambiar de jugador y crear varios perfiles en un mismo navegador.
- Cada perfil dispone de récords personales por duración y periodo, consultables desde **Mis récords**.
- El identificador del jugador combina un UUID generado en el navegador y el alias normalizado.
- Los perfiles y récords personales se guardan mediante `localStorage`, no mediante cookies.

Los datos locales normalmente se conservan al cerrar el navegador o actualizar el juego, pero pueden perderse al borrar los datos del sitio, usar navegación privada o por políticas del navegador. No se sincronizan entre dispositivos o navegadores.

## Características

- Selección personalizada de las tablas del 0 al 10.
- Preguntas aleatorias con ponderación: tabla del 0 (0,25), tablas del 1 y del 10 (0,5) y resto de tablas (1).
- Corrección inmediata y avance automático a la siguiente pregunta.
- Respuestas mediante el botón Comprobar o la tecla Enter.
- Interfaz adaptable a ordenadores, móviles y tabletas.
- Sin instalación ni registro de cuentas.

## Tecnología y arquitectura

| Componente | Tecnología |
| --- | --- |
| Interfaz y lógica del juego | HTML5, CSS y JavaScript sin frameworks |
| Alojamiento | GitHub Pages |
| Perfiles y récords personales | Web Storage API (`localStorage`) |
| API del ranking | Google Apps Script |
| Almacenamiento global | Google Sheets |

El navegador envía los resultados de competición a la API mediante HTTP POST y consulta las clasificaciones mediante HTTP GET. La hoja de cálculo no necesita ser pública. La API se encarga de validar el formato de los resultados, ordenar las marcas y gestionar los límites de cada clasificación.

## Privacidad y limitaciones

Utiliza un alias, especialmente si el jugador es menor de edad. Los alias clasificados, sus resultados y la fecha y hora del registro son visibles públicamente en el ranking. El identificador generado en el navegador se envía al backend junto con los resultados; no identifica físicamente al dispositivo.

El sistema no utiliza autenticación real. Un mismo jugador puede aparecer varias veces si cambia de navegador, dispositivo o alias. La validación básica del servidor no impide todas las manipulaciones de puntuaciones. El ranking requiere conexión a Internet y disponibilidad de la API; si falla la conexión, el juego puede conservar el récord local cuando el navegador permite el almacenamiento.

## Ejecución local y despliegue

Abre el HTML mediante un servidor web local (por ejemplo, `python -m http.server 8000`) y accede desde `http://localhost:8000`. Para publicar en GitHub Pages, utiliza `index.html` como página de entrada.

Para desplegar una instancia independiente del ranking, configura una hoja de Google Sheets con la pestaña `Ranking`, instala el backend de Apps Script, ejecuta su función `setup`, publica la aplicación web y sustituye la constante `API` del HTML por la URL de tu propia implementación. No compartas públicamente la hoja de cálculo.

## Licencia

Consulta el archivo `LICENSE` del repositorio, si existe. En ausencia de una licencia explícita, no se conceden permisos generales de reutilización o redistribución del código.

## Actualización: jugadores centralizados

Esta versión sustituye los perfiles UUID por ID numéricos permanentes. En Google Sheets, crea la pestaña `Jugadores` con columnas `ID`, `NOMBRE`, `ACTIVO` (TRUE/FALSE). No reutilices IDs. Sustituye el script por `Codigo.gs`, ejecuta `setup` y actualiza la implementación web existente. Los nombres se consultan desde la hoja; los récords locales usan una nueva clave v2 y no migran los anteriores. El ranking anterior con UUID no es compatible: exporta una copia antes de actualizar y elimina sus filas de datos si quieres empezar de cero. El selector de récords permite consultar los cuatro periodos mediante tarjetas. La semana usa ISO 8601. Se requiere conexión para cargar jugadores. No hay autenticación ni protección completa contra puntuaciones manipuladas.
