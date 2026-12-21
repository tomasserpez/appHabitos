# Bitácora de appHabitos

Registro cronológico de cada iteración de trabajo. Formato definido en `CLAUDE.md`.

---

## Iteración 1 — 2026-12-14 — Definición del plan

- **Rama:** sin rama (aún no hay repositorio Git)
- **Qué se hizo:** se relevaron los requisitos de hábitos, gamificación, exportación y uso desde iPhone, y se definieron las decisiones técnicas del plan por rondas de preguntas al usuario.
- **Decisiones tomadas (y quién las tomó):**
  - Vue 3 + Vite + PWA (usuario).
  - Datos solo en el iPhone con IndexedDB (usuario).
  - Backup asistido con la hoja de compartir de iOS y recordatorio cada 7 días (usuario).
  - Hosting en GitHub Pages (usuario).
  - Sin protección extra de acceso (usuario).
  - Comidas: texto libre con autocompletado (usuario).
  - Agua: botones de vaso y ml libres (usuario).
  - Extras restan XP (usuario).
  - Gamificación RPG con nivel y XP (usuario).
  - Exportación en PDF y Excel por rango elegible (usuario).
- **Archivos creados/modificados:** ninguno (solo conversación).
- **Tests y coverage:** no aplica.
- **Pendientes / próximos pasos:** definir valores de XP, niveles y canjes; confirmar librerías; crear el repositorio.

---

## Iteración 2 — 2026-12-14 — Documentación base y reglas de trabajo

- **Rama:** sin rama (aún no hay repositorio Git)
- **Qué se hizo:** se crearon `CLAUDE.md`, `README.md`, `docs/PLAN.md` y esta bitácora. Se dejaron escritas las reglas de ramas (`main`, `develop` y ramas desde `develop`), el requisito de tests unitarios con coverage mínimo del 70% y el requisito de documentarlo todo.
- **Decisiones tomadas (y quién las tomó):**
  - Estrategia de ramas `main` / `develop` / ramas desde `develop` (usuario).
  - Unit testing con coverage mínimo del 70% (usuario).
  - Bitácora de cada iteración y documentación completa (usuario).
  - Se trabaja en una carpeta propia del proyecto (usuario).
  - Vitest y Vue Test Utils figuran solo como propuesta, sin confirmar.
- **Archivos creados/modificados:** `CLAUDE.md`, `README.md`, `docs/PLAN.md`, `docs/BITACORA.md`.
- **Tests y coverage:** no aplica; aún no hay código.
- **Pendientes / próximos pasos:** confirmar si se inicializa Git aquí y con qué nombre de rama inicial; definir XP, niveles y canjes; confirmar librerías; arrancar la fase 1.

---

## Iteración 3 — 2026-12-14 — Valores de XP, niveles y tokens

- **Rama:** sin rama (aún no hay repositorio Git)
- **Qué se hizo:** el usuario dio valores provisionales de XP, rachas, niveles, categorías y la idea de premios con tokens. Se registraron en `docs/PLAN.md` y se analizó el balance.
- **Decisiones tomadas (y quién las tomó):**
  - Valores de XP, rachas, niveles y categorías como en `docs/PLAN.md`, marcados como estimativos (usuario).
  - Los premios se canjean con tokens, no con XP (usuario).
- **Análisis de balance (Claude):** con los valores dados, un día perfecto con rachas al tope suma unos 4000 XP (4 niveles por día); un reset de 100 niveles se alcanza en unos 25 días y una categoría en unos 4 meses. El bonus semanal de 300 XP es cerca del 1% del XP semanal y el descuento de 70 XP por extra es menos del 2% del XP diario, por lo que casi no tienen efecto. Riesgos detectados: acumular XP cargando muchas entradas de agua, y que perder una racha sea frustrante.
- **Archivos creados/modificados:** `docs/PLAN.md`, `docs/BITACORA.md`.
- **Tests y coverage:** no aplica.
- **Decisiones del usuario sobre el balance:** una racha por categoría; límite de cargas con XP por día; extra resta 200 XP; bonus por categoría en porcentaje; escudo de racha con tokens; tokens según la propuesta de Claude (1 por día perfecto, +3 por semana perfecta, +5 por reset). Detalle en `docs/PLAN.md`.
- **Decisión adicional del usuario:** un token también se gasta de forma planificada en un evento permitido (bar, asado), aunque se haya cargado todo. Cubre los extras del día y mantiene la racha de alimentación. Es el mismo premio que "comida libre", a 3 tokens.
- **Límite de uso (usuario):** el evento permitido no puede usarse todos los días. Se eligió combinar máximo por semana y descanso entre usos, con 1 por semana y 7 días. Nota de Claude: 1 por semana calendario y 7 días de descanso se solapan, porque el descanso de 7 días ya impide más de un uso en cualquier período de 7 días. Resolución del usuario: solo descanso de 7 días para el evento permitido, y sin límite propio para el escudo de racha ni el día libre.
- **Aprobado por el usuario:** máximos de cargas con XP por día (comidas 4, agua 4, caminata 1, piano 2), bonus de +5% por categoría y costos de premios (evento permitido 3, escudo de racha 4, día libre 7 tokens).
- **Pendientes / próximos pasos:** nombres de las categorías de nivel (el usuario dio una lista de ejemplo), confirmar Git (`main` y `develop`) y las librerías (Vitest, Vue Test Utils, Pinia, Dexie, jsPDF, SheetJS), y arrancar la fase 1.

---

## Iteración 4 — 2026-12-14 — Fase 1: esqueleto del proyecto

- **Rama:** `feature/fase-1-esqueleto` (desde `develop`)
- **Qué se hizo:** se inicializó Git con `main` y `develop` y un primer commit con la documentación. Se creó el proyecto Vue 3 + Vite con plugin PWA, Pinia, Dexie, jsPDF, SheetJS, Vitest, Vue Test Utils y fake-indexeddb. Se configuró coverage con umbral del 70% y un workflow de GitHub Actions para desplegar en GitHub Pages. Se escribieron una pantalla mínima, una utilidad de fecha y la base Dexie con tests.
- **Decisiones tomadas (y quién las tomó):**
  - Git con `main` y `develop`, y librerías de la fase 1 (usuario).
  - La ruta base de la PWA se toma de la variable `VITE_BASE`, que el workflow completa con el nombre del repositorio (Claude, para no asumir el nombre del repo).
  - Nombres de las categorías de nivel: queda la lista de ejemplo del usuario, sin confirmar.
- **Archivos creados/modificados:** `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `src/` (`main.js`, `App.vue`, `utils/fecha.js`, `db/database.js` y sus tests), `.github/workflows/deploy.yml`, `README.md`.
- **Tests y coverage:** 4 tests en 3 archivos, todos pasan. Coverage 100% (umbral 70%). El build de producción genera el service worker.
- **Pendientes / próximos pasos:**
  - Íconos de la PWA (aún no hay; sin ellos el ícono de la pantalla de inicio será genérico).
  - La librería `xlsx` de npm (0.18.5) tiene vulnerabilidades conocidas y no se actualiza en npm; se usará solo para escribir archivos propios. Evaluar la versión del sitio de SheetJS u otra librería antes de la fase 5.
  - Crear el repositorio en GitHub y activar Pages.
  - Fase 2: registro de alimentación, agua, caminata y piano.

---

## Iteración 5 — 2026-12-14 — Fase 2: registro de hábitos

- **Rama:** `feature/fase-2-registro` (desde `develop`, que ya incluye la fase 1)
- **Qué se hizo:** se mergeó la fase 1 a `develop` (commit de merge). En la fase 2 se implementó el registro de alimentación (comidas con autocompletado y extras), agua (vasos y ml libres), caminata y piano (con cronómetro o minutos), con navegación por día para cargar días anteriores y fecha y hora editables en cada entrada. Se agregó la base con las tablas de hábitos, un repositorio genérico, el store de Pinia, utilidades de fecha, metas, cronómetro y formato de registros, y los componentes de la pantalla "Hoy".
- **Decisiones tomadas (y quién las tomó):**
  - Vaso por defecto de 500 ml, configurable en la base (usuario).
  - Minutos de caminata y piano con cronómetro o escritos a mano (usuario).
  - Pantalla "Hoy" con cuatro tarjetas (usuario).
  - Extra con descripción, fecha, hora y comida asociada (usuario).
  - Al cargar un día anterior, la hora por defecto es la hora actual en ese día, editable (Claude; confirmar).
  - El cronómetro mide con la hora real y no con ticks, para que siga correcto si iOS pausa la pantalla (Claude).
  - Borrar un registro pide confirmación (Claude).
  - La pieza de piano actual ("Clair de Lune", dicha por el usuario) se guarda como ajuste y cada sesión de pieza registra su nombre.
- **Pedido nuevo del usuario:** animación de agujero negro que absorbe el número de la racha perdida y lo deja en cero. Se anotó en `docs/PLAN.md` para la fase 4, con los detalles por definir.
- **Archivos creados/modificados:** `src/db/` (`database.js`, `repositorio.js`), `src/stores/registro.js`, `src/utils/` (`fecha.js`, `metas.js`, `cronometro.js`, `registros.js`), `src/components/` (tarjeta, hoja de carga, lista y cinco formularios), `src/App.vue` y los tests `*.spec.js` correspondientes. `docs/PLAN.md` y `docs/BITACORA.md` actualizados.
- **Tests y coverage:** 47 tests en 9 archivos, todos pasan. Coverage: 97% sentencias, 97% ramas, 95% funciones, 97% líneas (umbral 70%). El build de producción funciona.
- **No verificado:** la app todavía no se probó a mano en un navegador ni en el iPhone; solo con tests automáticos y build.
- **Pendientes / próximos pasos:**
  - Probar la pantalla en el navegador y en el iPhone, y ajustar el diseño.
  - Pantalla de ajustes para cambiar tamaño del vaso y pieza actual (hoy solo existen en la base).
  - Editar registros existentes (por ahora solo se pueden eliminar); entra con el historial de la fase 3.
  - Fase 3: historial y calendario.
  - Fase 4: XP, niveles, tokens, animaciones y la animación del agujero negro.

---

## Iteración 6 — 2026-12-14 — Fase 3: historial, edición y ajustes

- **Rama:** `feature/fase-3-historial` (desde `develop`, que ya incluye las fases 1 y 2)
- **Qué se hizo:** se mergeó la fase 2 a `develop`. En la fase 3 se agregó una barra inferior con pestañas (Hoy, Historial, Ajustes), un calendario mensual que colorea cada día según cuántas de las 4 metas se cumplieron y abre ese día al tocarlo, la edición de registros al tocarlos en la lista (incluida la fecha y la hora), y una pantalla de Ajustes para el tamaño del vaso y la pieza de piano actual.
- **Decisiones tomadas (y quién las tomó):**
  - Calendario mensual, edición tocando el registro, pantalla de Ajustes en esta fase y barra inferior con pestañas (usuario).
  - La navegación entre vistas se resuelve con un estado simple, sin sumar una librería de rutas (Claude).
  - El calendario usa 5 tonos: de 0 a 4 metas cumplidas, con el cuarto en verde (Claude; ajustable).
  - Los días futuros no se pueden abrir en el calendario (Claude).
  - Al editar una comida o un extra se oculta la pestaña para cambiar de tipo (Claude).
- **Archivos creados/modificados:** `src/components/` (`TabBar.vue`, `Calendario.vue`, `Ajustes.vue`; formularios y lista con modo edición), `src/utils/` (`calendario.js`, `resumen.js`), `src/stores/registro.js` (actualizar y resumen del mes), `src/db/repositorio.js` (consulta por rango), `src/App.vue` y los tests correspondientes.
- **Tests y coverage:** 70 tests en 12 archivos, todos pasan. Coverage: 97% sentencias, 96% ramas, 96% funciones, 98% líneas (umbral 70%). El build funciona.
- **Revisión en el navegador (ancho de iPhone):** se probaron el calendario, abrir un día anterior, la edición de un registro de agua y la pantalla de Ajustes. Se encontró y corrigió un fallo: la barra inferior tapaba el final de la hoja de carga y la lista de registros. Falta probar en un iPhone real.
- **Pendientes / próximos pasos:**
  - Fase 4: XP, niveles, tokens, animaciones y la animación del agujero negro.
  - Íconos de la PWA.
  - Fase 5: exportación (PDF y Excel), backup y recordatorio cada 7 días.

---

## Iteración 7 — 2026-12-14 — Fase 4: gamificación y temática espacial

- **Rama:** `feature/fase-4-gamificacion` (desde `develop`, que ya incluye las fases 1 a 3)
- **Qué se hizo:** se mergeó la fase 3 a `develop`. En la fase 4 se construyó la lógica del juego como una simulación pura que recorre toda la historia día por día (`src/game/`): XP por cargas con máximo diario, hitos, rachas por hábito, penalización de extras, niveles 1 a 100 con resets, 8 categorías con +5% de XP cada una, tokens (día perfecto, semana perfecta lunes a domingo, reset), evento permitido con descanso de 7 días, día libre y escudo de racha automático. Se agregó la tabla `canjes` (versión 3 de la base), el store del juego, la barra de nivel en Hoy, la pestaña Perfil, las celebraciones (XP, meta, nivel, reset, categoría), el aviso de escudos con "Deshacer", la animación del agujero negro, el fondo espacial animado (nebulosas, tres capas de estrellas, planeta, estrellas fugaces) y el tema visual con variables CSS.
- **Decisiones tomadas (y quién las tomó):**
  - XP recalculado desde los registros; semana perfecta lunes a domingo; día libre congela rachas; bonus +5% a todo el XP ganado; categorías Hierro a Rubí (usuario).
  - Escudo automático con aviso al abrir la app y botón "Deshacer", sin notificaciones push; agujero negro al abrir la app después del día fallado (usuario).
  - Animaciones en XP, meta, nivel, reset y categoría; barra de nivel en Hoy más pestaña Perfil (usuario).
  - Temática cosmos con nebulosas, mucho movimiento, junto con la gamificación (usuario).
  - Interruptor de efectos en Ajustes que aquieta todo y reemplaza las animaciones por avisos simples; se aplica al instante y se guarda (usuario).
  - Reglas que completé yo para poder implementar (confirmar): el XP de las cargas cuenta aunque sea día libre, pero no los hitos ni la racha; un evento permitido mantiene la racha de alimentación pero ese día no cuenta como meta cumplida; el evento se puede pagar con el token que se gana ese mismo día; los premios se pueden usar hoy o en días anteriores, nunca en el futuro; en la primera apertura no se muestra el pasado; el sistema también respeta la preferencia de iOS "reducir movimiento".
  - El sistema respeta la preferencia de iOS de reducir movimiento, además del interruptor propio (Claude).
- **Archivos creados/modificados:** `src/game/` (`reglas.js`, `simulador.js`), `src/stores/juego.js`, `src/styles/tema.css`, `src/components/` (`EspacioFondo`, `BarraNivel`, `Perfil`, `AgujeroNegro`, `NovedadesHost`, `CelebracionHost`, `TabBar` con 4 pestañas, `Ajustes` con efectos), `src/db/database.js`, `src/utils/resumen.js`, `src/App.vue`, `src/stores/registro.js` y los tests correspondientes.
- **Tests y coverage:** 122 tests en 16 archivos, todos pasan. Coverage: 97% sentencias, 96% ramas, 95% funciones, 98% líneas (umbral 70%). El build funciona.
- **Revisión en el navegador (ancho de iPhone):** se probaron el tema, la barra de nivel, el agujero negro con datos de prueba (el número gira hacia el centro y queda en 0, y pasa a la siguiente racha perdida), la pestaña Perfil y el interruptor de efectos (con efectos apagados no queda ninguna animación activa). Los datos de prueba se borraron. No se probó en un iPhone real, ni el rendimiento y el consumo de batería de las animaciones.
- **Observación de balance:** con los valores definidos, tres días perfectos seguidos llevan al nivel 10; un día perfecto con rachas altas suma unos 4000 XP, es decir unos 4 niveles por día. El ritmo del primer mes es muy rápido; los valores están en `src/game/reglas.js` para ajustarlos.
- **Pendientes / próximos pasos:**
  - Probar en un iPhone real y vigilar el consumo de batería del fondo animado.
  - Íconos de la PWA.
  - Fase 5: exportación (PDF y Excel por rango), backup y restauración con recordatorio cada 7 días.
  - Fase 6: pulido.

---

## Iteración 8 — 2026-12-14 — Fase 5: exportación, backup y recordatorio

- **Rama:** `feature/fase-5-exportacion` (desde `develop`, que ya incluye las fases 1 a 4)
- **Qué se hizo:** se mergeó la fase 4 a `develop`. En la fase 5 se agregó, dentro de Ajustes, la exportación de alimentación para la nutricionista (PDF con un bloque por día y Excel con dos hojas, "Por día" y "Registros") con atajos de 7, 14 y 30 días y un rango personalizado; el backup completo en un archivo JSON entregado con la hoja de compartir de iOS (con descarga como alternativa); la restauración con pregunta cada vez entre reemplazar todo o combinar; y el cartel de recordatorio en Hoy cuando pasaron 7 días, descartable por hoy, con los días configurables.
- **Decisiones tomadas (y quién las tomó):**
  - PDF por día y Excel con dos hojas; rangos 7, 14, 30 días y personalizado; pregunta cada vez al restaurar; `write-excel-file` en lugar de `xlsx`; todo dentro de Ajustes; cartel en Hoy (usuario).
  - La librería `xlsx` se quitó del proyecto (Claude, por las vulnerabilidades conocidas, según lo hablado).
  - Combinar compara el contenido de cada registro sin el id, para no duplicar si se importa dos veces (Claude).
  - Si nunca se hizo un backup, el recordatorio cuenta desde el primer registro; un backup cancelado en la hoja de compartir no cuenta como hecho (Claude).
  - El backup no incluye la fecha del último backup ni el descarte del aviso, y al reemplazar se conservan esos dos valores del teléfono (Claude).
  - El rango máximo de exportación es de un año y los días sin registros aparecen igual en el PDF y en la hoja "Por día", para que se vean los huecos (Claude).
- **Archivos creados/modificados:** `src/export/` (`datos.js`, `pdf.js`, `excel.js`, `compartir.js`, `backup.js`, `recordatorio.js`), `src/stores/datos.js`, `src/components/` (`SeccionExportar`, `SeccionBackup`, `CartelBackup`, `Ajustes`), `src/utils/fecha.js`, `src/App.vue`, `package.json` y los tests correspondientes.
- **Error encontrado y corregido:** al restaurar, IndexedDB no puede clonar los proxies reactivos de Vue ("DataCloneError"). Lo detectó un test; se corrigió guardando el backup leído en un `shallowRef`.
- **Tests y coverage:** 171 tests en 20 archivos, todos pasan. Coverage: 97% sentencias, 97% ramas, 95% funciones, 98% líneas (umbral 70%). El build funciona.
- **Revisión:** en el navegador (ancho de iPhone) se vieron el cartel de recordatorio, el botón "Ir al backup" y las secciones de Ajustes. Se generaron un PDF y un Excel de muestra: el PDF se vio renderizado (tildes correctas, días sin registro en gris, extras en negrita) y el Excel se revisó por su contenido interno. No se probó la hoja de compartir de iOS, ni abrir el archivo en Excel o Numbers, ni restaurar un backup real en el iPhone. En el navegador del panel no se pulsaron los botones de exportar y backup para no descargar archivos.
- **Pendientes / próximos pasos:**
  - Probar en un iPhone real: compartir PDF, Excel y backup hacia Archivos, y restaurar.
  - Íconos de la PWA.
  - Fase 6: pulido, revisión del balance de XP y prueba de batería con el fondo animado.

---

## Iteración 9 — 2026-12-14 — Fase 6: íconos, balance de XP y accesibilidad

- **Rama:** `feature/fase-6-pulido` (desde `develop`, que ya incluye la fase 5)
- **Qué se hizo:** se mergeó la fase 5 a `develop`. Se creó el ícono de la PWA (agujero negro tragando una estrella) en SVG y en PNG de 180, 192 y 512 px más una versión "maskable"; se agregaron al manifest y a `index.html` (apple-touch-icon). Se rebalanceó el XP para que un día perfecto dé como máximo unos 2 niveles. Se mejoró la accesibilidad: contraste de los botones con texto blanco (ahora sobre el violeta más oscuro), tamaño táctil mínimo de 44 px en botones pequeños y mayor contraste en la barra de pestañas.
- **Decisiones tomadas (y quién las tomó):**
  - Diseño del ícono: agujero negro tragando una estrella (usuario).
  - Máximo de unos 2 niveles por día, logrado escalando XP a la mitad: carga 50, hito 250, racha 50 (+12 por día, tope 150); extra sigue en -200 (usuario).
  - Alcance del pulido: solo íconos, balance y accesibilidad/detalles visuales (usuario).
  - Colores y gradientes del ícono, y el script `scripts/generar-iconos.sh` con `sips` (Claude).
- **Archivos creados/modificados:** `public/` (íconos), `scripts/generar-iconos.sh`, `vite.config.js`, `index.html`, `src/game/reglas.js` y sus tests, estilos de varios componentes, `docs/PLAN.md`, `README.md`.
- **Tests y coverage:** 171 tests en 20 archivos, todos pasan. Coverage: 97% sentencias, 97% ramas, 95% funciones, 98% líneas (umbral 70%). El build funciona, también con `VITE_BASE=/appHabitos/` (las rutas de íconos quedan bien).
- **Revisión:** se vio el ícono renderizado. No se probó en un iPhone real (ícono en la pantalla de inicio, batería del fondo animado, hoja de compartir).
- **Pendientes / próximos pasos:**
  - Probar todo en un iPhone real.
  - Crear el repositorio en GitHub, activar Pages y desplegar (requiere tu confirmación).
  - Las XP ya acumuladas se recalculan solas con los valores nuevos.

---

## Iteración 10 — 2026-12-14 — Publicación y despliegue

- **Rama:** `docs/despliegue` (desde `develop`)
- **Qué se hizo:** se mergeó la fase 6 a `develop` y `develop` a `main`. Se creó el repositorio remoto público, se subieron `main` y `develop`, y se activó GitHub Pages con el origen "GitHub Actions". El workflow (tests con coverage, build y deploy) terminó en verde y la app quedó publicada.
- **Decisiones tomadas (y quién las tomó):**
  - Repositorio público con el nombre `appHabitos` (usuario).
  - No registrar en la documentación la URL de la app ni datos personales (usuario).
- **Archivos creados/modificados:** `docs/BITACORA.md`.
- **Tests y coverage:** el workflow corrió los tests con coverage antes del build y pasó (local: 171 tests, 97% de coverage).
- **Pendientes / próximos pasos:**
  - Instalar la app en el iPhone desde Safari ("Agregar a pantalla de inicio") y probar ícono, batería con el fondo animado, hoja de compartir, exportación y restauración de backup.

---

## Iteración 11 — 2026-12-17 — Fase 7: hábitos editables

- **Rama:** `feature/fase-7-modulos` (desde `develop`)
- **Qué se hizo:** se agregó la pantalla "Editar hábitos" en Hoy. Caminata y piano dejaron de ser fijos: ahora son hábitos de minutos con nombre, meta, opciones y cargas con XP editables, y se pueden agregar y quitar otros. La base pasó a la versión 5 con una tabla `minutos` y migración automática de las tablas `caminatas` y `piano`; los backups de la versión 1 se convierten al leerlos. El simulador del juego recibe la lista de hábitos y evalúa cada día con los hábitos y la meta que había ese día. Se quitó el ajuste "Pieza de piano actual" (ahora es una opción del hábito Piano). El calendario cuenta las metas del día según los hábitos activos. Se agregó `GestorGastosV2/` a `.gitignore` antes de cualquier otra cosa, porque tiene datos financieros reales.
- **Decisiones tomadas (y quién las tomó):**
  - Renombrar, cambiar meta y agregar/quitar hábitos; Alimentación y Agua fijos (usuario).
  - Al reemplazar un hábito se conserva el historial viejo con su nombre original (usuario).
  - La meta nueva rige desde hoy en adelante (usuario).
  - Cargas con XP: 1 por defecto, editables de 1 a 4 (usuario).
  - Medicación solo como registro, sin XP (usuario); gestor de gastos completo y por etapas, en una pestaña, con Excel de Sheets, backup propio y datos fuera del repositorio (usuario).
  - Quitar un hábito lo marca con fecha de fin en vez de borrarlo, y renombrar es solo cosmético porque el id no cambia (Claude).
  - Backup en formato versión 2; se pueden restaurar los de la versión 1 (Claude).
- **Archivos creados/modificados:** `src/utils/habitos.js`, `src/utils/resumen.js`, `src/utils/metas.js`, `src/game/simulador.js`, `src/game/reglas.js`, `src/db/database.js`, `src/stores/` (`registro`, `juego`, `datos`), `src/export/backup.js`, `src/components/` (`EditorHabitos`, `FormHabito`, `FormMinutos`, `Calendario`, `Ajustes`, `Perfil`, `CelebracionHost`, `NovedadesHost`, `SeccionBackup`), `src/App.vue`, tests, `.gitignore`, `CLAUDE.md`, `README.md`, `docs/PLAN.md`.
- **Tests y coverage:** 193 tests, todos pasan. Coverage: 97% sentencias, 96% ramas, 95% funciones, 98% líneas (umbral 70%). Incluye tests de migración de la base y de backups viejos.
- **Revisión:** se vio la pantalla "Editar hábitos" con ancho de iPhone en el navegador del panel. No se probó la migración con los datos reales del iPhone.
- **Pendientes / próximos pasos:**
  - Fase 8: medicación.
  - Fases 9 en adelante: gestor de gastos por etapas.
  - Antes de publicar, probar en el iPhone que la migración conserva caminatas y piano.

---

## Iteración 12 — 2026-12-17 — Fase 8: medicación

- **Rama:** `feature/fase-8-medicacion` (desde `develop`, que ya incluye la fase 7)
- **Qué se hizo:** se mergeó la fase 7 a `develop`. Se agregó la medicación: una tarjeta en Hoy muestra cuántas tomas del día se hicieron; al tocarla se abre una hoja con las tomas previstas ordenadas por horario, con el botón "Tomada" (guarda la hora actual), un selector para corregir la hora real y "Deshacer". Desde "Mis medicamentos" se agregan, editan y quitan medicamentos con nombre, dosis y nota opcionales, horarios y días de la semana. Las tomas se cruzan con lo previsto; las que no corresponden a ningún horario vigente aparecen como "Otras tomas registradas". La base pasó a la versión 6 con las tablas `medicamentos` y `tomas`, y el backup a la versión 3. Se corrigió que la barra inferior tapaba el final de las hojas de carga: ahora la hoja se dibuja en el `<body>` por encima de la barra.
- **Decisiones tomadas (y quién las tomó):**
  - Horarios y días de la semana por medicamento; tarjeta en Hoy; hora actual editable al marcar; nombre, dosis y nota (usuario).
  - Solo registro, sin XP, rachas ni día perfecto (usuario, fase 7).
  - Un cambio de horarios o días rige desde hoy (se guarda por tramos, igual que la meta de los hábitos) y quitar un medicamento conserva las tomas ya registradas (Claude, por coherencia con los hábitos).
  - La hoja se pasa al `<body>` con `Teleport` para arreglar la superposición con la barra inferior (Claude).
- **Archivos creados/modificados:** `src/utils/medicacion.js`, `src/stores/medicacion.js`, `src/components/` (`PanelMedicacion`, `FormMedicamento`, `HojaCarga`), `src/db/database.js`, `src/export/backup.js`, `src/App.vue`, tests, `docs/PLAN.md`, `README.md`.
- **Tests y coverage:** 209 tests, todos pasan. Coverage: 97% sentencias, 96% ramas, 95% funciones, 98% líneas (umbral 70%).
- **Revisión:** se vieron la hoja de medicación y el formulario con ancho de iPhone en el navegador del panel. No se probó con el iPhone real.
- **Pendientes / próximos pasos:**
  - Fases 9 en adelante: gestor de gastos por etapas.
  - No hay avisos ni notificaciones de horario: la app no puede enviarlos sin un servidor externo (decisión de la fase 4); la tarjeta muestra lo que falta al abrirla.

---

## Iteración 13 — 2026-12-18 — Fase 9: gestor de gastos, base y carga

- **Rama:** `feature/fase-9-gastos-base` (desde `develop`, que ya incluye la fase 8)
- **Qué se hizo:** se mergeó la fase 8 a `develop`. Se agregó la quinta pestaña "Gastos" con menú interno (Hoy, Cargar, Datos) y botón para volver a los hábitos. Los cálculos del gestor original se portaron a un módulo propio de funciones puras y se comprobó que dan los mismos resultados que el original, con datos inventados y también con el archivo real del usuario (solo se comparó que coincidieran; no se copió ningún dato). Los datos de gastos viven en una base aparte. Sin datos el gestor arranca en blanco. En Datos se carga el Excel de Google Sheets (con confirmación antes de reemplazar), se hace y restaura un backup propio de gastos, se ajustan el tipo de cambio y la plata para comida y se borra todo. En Hoy se ven la plata para comida, el próximo vencimiento, la deuda, avisos, lo previsto sin registrar y atajos. En Cargar se registran gastos (con cuotas si es con tarjeta), ingresos y pagos de tarjeta.
- **Decisiones tomadas (y quién las tomó):**
  - Quinta pestaña "Gastos", backup propio separado, cargar el Excel de Google Sheets, portar todo en etapas (usuario).
  - Instalar `read-excel-file` para leer el Excel; `npm audit` no muestra vulnerabilidades nuevas por esta librería (usuario).
  - Al cargar un archivo se reemplaza todo, mostrando antes cuántos registros trae y pidiendo confirmar (usuario).
  - Base aparte `appGastos` con una tabla por hoja del Excel, y formato de backup propio (Claude, por la privacidad que pidió el usuario).
  - Crear tarjetas a mano queda para la fase 10: el gestor original no lo permitía (las tarjetas venían de la migración) y hay que decidir con el usuario cómo se hace.
- **Archivos creados/modificados:** `src/gastos/` (`logica`, `basedatos`, `excel`, `backup`, `formato` y sus tests), `src/stores/gastos.js`, `src/components/gastos/` (`PantallaGastos`, `GastosHoy`, `CargarGasto`, `GastosDatos`), `src/components/TabBar.vue`, `src/App.vue`, `tests/datosGastos.js` (datos inventados), tests, `package.json`, `CLAUDE.md`, `README.md`, `docs/PLAN.md`.
- **Tests y coverage:** 271 tests, todos pasan. Coverage: 94,8% sentencias, 90,6% ramas, 92,4% funciones, 96,1% líneas (umbral 70%).
- **Revisión:** se vieron Hoy, Cargar y Datos de Gastos con ancho de iPhone en el navegador del panel. No se probó con el iPhone real ni se eligió un Excel desde el selector de archivos (la lectura se probó con el archivo real por fuera de la app).
- **Pendientes / próximos pasos:**
  - Fase 10: Mi mes, Fijos y Tarjetas (incluye crear tarjetas a mano).
  - Fase 11: simulador y deuda.
  - La carpeta `GestorGastosV2/` sigue fuera del repositorio.

---

## Iteración 14 — 2026-12-18 — Fase 10: gastos, Mi mes, Fijos y Tarjetas

- **Rama:** `feature/fase-10-gastos-tarjetas-fijos` (desde `develop`, que ya incluye la fase 9)
- **Qué se hizo:** se mergeó la fase 9 a `develop`. Se agregaron al menú de Gastos las secciones Mi mes (plata disponible, desglose, categorías y lista de lo cargado con borrado), Fijos (alta, edición y cambio de monto desde un mes) y Tarjetas (deuda, resúmenes, carga de resumen real, edición y alta a mano). La acción `tarjeta` de la lógica ahora también crea tarjetas y edita nombre, TEM, IVA y días de cierre y vencimiento. El menú se desplaza solo para dejar a la vista la sección activa.
- **Decisiones tomadas (y quién las tomó):**
  - Formulario completo para crear tarjetas a mano; Mi mes, Fijos y Tarjetas con edición desde esta fase (usuario).
  - TEM e IVA se escriben en porcentaje y se guardan como fracción, como en la planilla original (Claude).
  - Borrar un fijo o una tarjeta no se ofrece: se desactiva el fijo; el original tampoco las borraba (Claude, por coherencia con el original).
- **Archivos creados/modificados:** `src/gastos/logica.js` (acción `tarjeta`), `src/components/gastos/` (`MiMes`, `Fijos`, `FormFijo`, `Tarjetas`, `FormTarjeta`, `FormResumen`, `PantallaGastos`), tests, `docs/PLAN.md`, `README.md`.
- **Tests y coverage:** 276 tests, todos pasan. Coverage: 94,0% sentencias, 91,0% ramas, 89,7% funciones, 95,1% líneas (umbral 70%).
- **Revisión:** se vio el formulario de nueva tarjeta con ancho de iPhone en el navegador del panel. No se probó con el iPhone real.
- **Pendientes / próximos pasos:**
  - Fase 11: Simular (cuánto pagar este mes) y Deuda (proyección y cuotas por pagar).

---

## Iteración 15 — 2026-12-18 — Fase 11: gastos, Simular y Deuda

- **Rama:** `feature/fase-11-gastos-simulador-deuda` (desde `develop`, que ya incluye la fase 10)
- **Qué se hizo:** se agregaron al menú de Gastos las secciones Simular (cuánto se puede pagar de una tarjeta en un mes, con lo que queda debiendo, el próximo resumen estimado y guardar el pago previsto) y Deuda (deuda de hoy, mes sin deuda, gráfico mes a mes con detalle, guardar o adelantar cuotas, ahorro acumulado, lista de cuotas, cambio de sueldo y compras con tarjeta). Es una copia fiel de las pantallas del gestor original, con el estilo de la app. Con esto el gestor está completo.
- **Decisiones tomadas (y quién las tomó):**
  - Portar todo el gestor, en etapas (usuario, al inicio).
  - Las pantallas siguen al original; donde el original usaba solo la primera tarjeta (plan y compras estimadas en Deuda) se agregó un selector de tarjeta si hay más de una (Claude; no cambia lo que hace con una sola).
  - Esta fase se hizo sin preguntas nuevas por ser copia del original (Claude).
- **Archivos creados/modificados:** `src/components/gastos/` (`Simular`, `Deuda`, `PantallaGastos`), `src/App.spec.js`, `docs/PLAN.md`, `README.md`.
- **Tests y coverage:** 280 tests, todos pasan. Coverage: 93,9% sentencias, 90,7% ramas, 89,3% funciones, 95,2% líneas (umbral 70%).
- **Revisión:** se vio Deuda con datos inventados con ancho de iPhone en el navegador del panel (esos datos se borraron del navegador después). No se probó con el iPhone real.
- **Pendientes / próximos pasos:**
  - Probar en el iPhone: cargar el Excel real desde el selector de archivos, backup de gastos y la hoja de compartir.
  - Nada de las fases 7 a 11 se subió a GitHub todavía.

---

## Iteración 16 — 2026-12-18 — Fase 12: registro de peso

- **Rama:** `feature/fase-12-peso` (desde `develop`)
- **Qué se hizo:** se agregó el registro de peso. Una tarjeta «Peso» en Hoy muestra el último peso; al tocarla se abre una hoja para cargar un pesaje (kilos con un decimal, fecha y hora actuales y editables), con un gráfico de evolución y la lista de pesajes con la diferencia respecto del anterior, corrección de fecha y borrado. La exportación para la nutricionista suma un tilde «Incluir peso»: si está activo, el PDF lleva una sección «Peso» y el Excel una hoja «Peso» con los pesajes del rango. La base pasó a la versión 7 (tabla `pesos`) y el backup a la versión 4. Además, al restaurar un backup ahora también se recargan medicación y peso (antes la medicación no se refrescaba hasta reabrir la app).
- **Decisiones tomadas (y quién las tomó):**
  - Tarjeta en Hoy, kilos con un decimal, lista con gráfico, sin XP, tilde de exportación apagado por defecto (usuario).
  - Se aceptan pesos entre 20 y 400 kg, con coma o punto, para evitar errores de tipeo (Claude).
  - La tarjeta se muestra como cumplida si ya se cargó un peso hoy, solo como señal visual (Claude, igual que la medicación).
- **Archivos creados/modificados:** `src/utils/peso.js`, `src/stores/peso.js`, `src/components/PanelPeso.vue`, `src/db/database.js`, `src/export/` (`backup`, `datos`, `excel`, `pdf`), `src/components/` (`SeccionExportar`, `SeccionBackup`), `src/App.vue`, tests, `CLAUDE.md`, `README.md`, `docs/PLAN.md`.
- **Tests y coverage:** 303 tests, todos pasan. Coverage: 94,1% sentencias, 90,9% ramas, 89,7% funciones, 95,3% líneas (umbral 70%).
- **Revisión:** se vio la hoja de peso con ancho de iPhone en el navegador del panel (con pesajes de prueba, borrados después). No se abrió el PDF ni el Excel exportados con peso, ni se probó en el iPhone real.
- **Pendientes / próximos pasos:**
  - Probar en el iPhone la exportación con el tilde y abrir el Excel en Numbers o Excel.

---

## Iteración 17 — 2026-12-18 — Fase 13: gastos en modo simple

- **Rama:** `feature/gastos-modo-simple` (desde `develop`)
- **Qué se hizo:** como la app se va a compartir, todo lo que da a entender deuda queda oculto salvo que se cargue un Excel de gastos. Sin Excel no aparecen Simular ni Deuda, la tarjeta de deuda ni el próximo vencimiento en Hoy, los avisos de resúmenes, el pago de tarjeta en Cargar, el sobrante del mes anterior y el pago de tarjetas en Mi mes, ni los saldos, intereses y resúmenes en Tarjetas. La plata del mes se calcula sin arrastres. Tarjetas queda para las cuotas: se crea con nombre y días de cierre y vencimiento y muestra las cuotas pendientes. Al cargar un Excel se guarda una marca en la configuración de gastos y se habilita todo; el backup de gastos conserva la marca.
- **Decisiones tomadas (y quién las tomó):**
  - Se habilita al cargar un Excel de gastos; Tarjetas y cuotas quedan, sin deuda; se oculta todo lo de deuda y arrastre en Hoy y Mi mes (usuario).
  - Sin Excel, «Mi mes» descuenta las cuotas, compras y servicios con tarjeta del resumen que vence ese mes (Claude).
  - Restaurar un backup de gastos conserva lo que tenía: uno hecho sin la marca no habilita las funciones de deuda (Claude).
- **Archivos creados/modificados:** `src/gastos/modo.js` y su test, `src/stores/gastos.js`, `src/components/gastos/` (`PantallaGastos`, `GastosHoy`, `CargarGasto`, `MiMes`, `Tarjetas`, `FormTarjeta`, `GastosDatos`), `src/App.spec.js`, `docs/PLAN.md`, `README.md`.
- **Tests y coverage:** 313 tests, todos pasan. Coverage: 94,1% sentencias, 90,9% ramas, 89,8% funciones, 95,3% líneas (umbral 70%).
- **Revisión:** ver pendientes.
- **Pendientes / próximos pasos:**
  - Quien ya tenga datos de gastos cargados sin la marca (por ejemplo desde un backup anterior) los ve en modo simple hasta cargar el Excel de nuevo.
  - Probar en el iPhone que, con el Excel propio cargado, todo vuelve a aparecer.

---

## Iteración 18 — 2026-12-18 — Arreglo del calendario de Historial

- **Rama:** `fix/calendario-desborde` (desde `develop`)
- **Qué se hizo:** en el calendario de Historial los números de los días no quedaban centrados en sus celdas, las filas tenían alturas desparejas y todo se veía corrido hacia un costado. La causa era que las celdas del calendario usaban la clase `dia`, que choca con la clase `dia` global de la pantalla Hoy (flex, `space-between` y margen inferior). Se renombró la clase del calendario a `celda`, se le fijó el centrado y las columnas pasaron a `minmax(0, 1fr)` para que ninguna se ensanche.
- **Decisiones tomadas (y quién las tomó):** nombre de clase nuevo `celda` (Claude; es un arreglo sin cambio de diseño).
- **Archivos creados/modificados:** `src/components/Calendario.vue`, `src/components/Calendario.spec.js`, `src/App.spec.js`, `docs/BITACORA.md`.
- **Tests y coverage:** 313 tests, todos pasan; el coverage no cambia de forma relevante (umbral 70%).
- **Revisión:** se verificó con ancho de iPhone en el navegador del panel: columnas alineadas con los días de la semana y filas de igual altura. No se probó en el teléfono real.
- **Pendientes / próximos pasos:** ninguno.

---

## Iteración 19 — 2026-12-21 — Gastos con el estilo del gestor original

- **Rama:** `feature/gastos-estilo-original` (desde `develop`)
- **Qué se hizo:** se rediseñó la pestaña Gastos tomando como referencia un video del gestor original de Google. Barra inferior propia (Hoy, Cargar, Mi mes, Deuda, Más); Mi mes con secciones desplegables; tarjetas con números grandes, emojis y barra de progreso; Cargar con botones para categoría y medio de pago. Para que sea más claro: Simular quedó como una sola cuenta paso a paso, los ingresos se cambian desde Mi mes → Entra, y el cambio de monto de un fijo muestra el mes y pide elegir «solo en ese mes» o «desde ese mes en adelante» (nunca cambia meses anteriores).
- **Decisiones tomadas (y quién las tomó):** barra propia de Gastos, reorganizar como el original, usar emojis con el tema espacial, editar ingresos en Mi mes → Entra y Simular en una sola cuenta (todas, el usuario). Wegoby, gym y el nuevo aguinaldo no se cargan en el código: son datos del teléfono y se cargan desde la app.
- **Archivos creados/modificados:** `src/styles/gastos.css`, `src/components/gastos/` (`BarraGastos.vue`, `Desplegable.vue`, `GastosMas.vue` nuevos; `PantallaGastos`, `GastosHoy`, `CargarGasto`, `MiMes`, `Fijos`, `FormFijo`, `Simular`, `Deuda` rediseñados), `src/gastos/formato.js` (`iconoCategoria`), `src/App.vue`, `src/App.spec.js`, README, `docs/PLAN.md`, `docs/BITACORA.md`.
- **Tests y coverage:** 316 tests pasan; coverage por encima del 70%.
- **Revisión:** se revisó en el navegador con ancho de iPhone y datos de prueba inventados (Hoy, Mi mes, Entra, Simular). No se probó en el teléfono ni con el Excel real.
- **Pendientes / próximos pasos:** cargar en la app los fijos Wegoby y gym desde enero y el aguinaldo de enero; revisar visualmente Tarjetas y Datos en el teléfono.
