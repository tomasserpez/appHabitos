# Plan del proyecto appHabitos

## Objetivo

Ayudar a construir mejores hábitos diarios con una app simple, de poco ruido visual y gamificada, usable desde un iPhone 15 Plus sin instalar una app nativa.

## Hábitos a registrar

| Hábito | Meta |
|---|---|
| Alimentación | 4 comidas diarias, con detalle de lo que se comió, más extras |
| Agua | Mínimo 2 L por día |
| Caminata | Mínimo 30 min por día, ideal 60 min (caminadora o calle) |
| Piano | Mínimo 30 min por día: Hanon (precalentamiento) y pieza actual (Clair de Lune) |

## Requisitos transversales

- Fácil de usar y con poco ruido visual.
- Gamificación RPG: XP, niveles, animaciones y canje de XP por premios.
- Cada entrada guarda fecha y hora; por defecto las actuales y editables.
- Se pueden cargar días anteriores.
- Exportación de alimentación para la nutricionista, en PDF y Excel, por rango elegible.
- Sin app nativa: funciona desde el navegador como PWA.

## Decisiones

| Tema | Decisión | Motivo |
|---|---|---|
| Framework | Vue 3 + Vite + plugin PWA | Elegido por el usuario |
| Datos | IndexedDB, solo en el iPhone | Sin servidor ni login; simple |
| Persistencia | Backup asistido (Web Share API) + recordatorio cada 7 días; `navigator.storage.persist()` como medida adicional | Protege ante borrado de datos de Safari; iOS no permite guardar archivos solo en segundo plano |
| Hosting | GitHub Pages | Elegido por el usuario; el usuario ya tiene cuenta |
| Protección | Ninguna extra | Los datos no están en el servidor; quien obtenga la URL solo ve una app vacía |
| Comidas | Texto libre con autocompletado | Elegido por el usuario |
| Agua | Botones de vaso (tamaño configurable) y ml libres | Elegido por el usuario |
| Extras | Restan XP | Elegido por el usuario |
| Gamificación | RPG con nivel y XP | Elegido por el usuario |
| Exportación | PDF y Excel por rango | Elegido por el usuario |
| Ramas Git | `main`, `develop` y ramas desde `develop` | Pedido por el usuario |
| Testing | Unit tests, coverage mínimo 70% | Pedido por el usuario |

## Arquitectura propuesta (a confirmar al implementar)

- **Vistas:** Hoy, Historial/Calendario, Perfil (nivel, logros, canjes), Exportar, Ajustes.
- **Estado:** Pinia.
- **Datos:** Dexie sobre IndexedDB. Tablas: `comidas`, `extras`, `agua`, `caminatas`, `piano`, `xp_eventos`, `canjes`, `config`.
- **PWA:** manifest, íconos y service worker para uso offline y pantalla completa.
- **Exportación:** jsPDF (PDF) y SheetJS (Excel), con selector de rango.
- **Tests:** Vitest + Vue Test Utils.
- **Deploy:** build con Vite, publicación en GitHub Pages (GitHub Actions).

## Fases

1. Esqueleto del proyecto, configuración de tests y coverage, PWA y deploy a GitHub Pages.
2. Registro de alimentación, agua, caminata y piano, con fecha y hora editables.
3. Historial y carga de días anteriores.
4. XP, niveles, animaciones y canjes.
5. Exportación a PDF y Excel, y backup/restauración con recordatorio.
6. Pulido visual y prueba en el iPhone.

## Sistema de XP, niveles y premios (valores provisionales del usuario)

Valores dados por el usuario, marcados como estimativos y sujetos a balanceo:

- **Carga:** cada entrada registrada suma 50 XP.
- **Hito completado (meta diaria de una categoría):** suma 250 XP.
- **Racha por categoría:** 50 XP el primer día, más 12 XP por cada día consecutivo, hasta un tope de 150 XP.
- **Extra (golosina u otro):** resta 70 XP.
- **Niveles:** del 1 al 100, cada nivel pide 1000 XP. Al llegar al nivel 100 hay un "reset" que suma 1 a un contador de resets.
- **Categorías:** cada 5 resets se sube de categoría, con nombres de piedras y metales de menor a mayor valor (ejemplo del usuario: hierro, cobre, bronce, plata, oro, diamante, esmeralda, rubí). Cada categoría suma un bonus semanal de 300 XP.
- **Premios:** no se canjean con XP sino con una moneda o token que se gana por rachas y hitos completados. Ejemplos del usuario: una comida permitida o un día libre.

Ver el análisis de balance en la iteración 3 de `docs/BITACORA.md`.

### Ajustes de balance decididos por el usuario

- **Racha:** una por categoría (comidas, agua, caminata, piano). Se suma solo los días que se cumple la meta de esa categoría.
- **Límite de XP por carga:** cada categoría da XP de carga hasta un máximo de cargas por día, para evitar farmear. El hito da 250 XP. Máximos de cargas con XP por día (aprobados): 4 en comidas, 4 en agua, 1 en caminata y 2 en piano.
- **Extra:** resta 200 XP (reemplaza los 70 XP provisionales). Nunca baja de nivel, solo el XP del nivel actual.
- **Rebalanceo de la fase 6 (usuario):** con los valores originales un día perfecto daba hasta 4300 XP (~4 niveles). Se pidió un máximo de unos 2 niveles por día y se eligió escalar a la mitad: carga 50, hito 250, racha 50 (+12 por día, tope 150). Un día perfecto da como máximo unos 1950 XP antes del bonus por categoría. Los extras siguen restando 200 XP.
- **Bonus por categoría:** en porcentaje de XP (reemplaza los 300 XP fijos semanales). Porcentaje aprobado: +5% de XP por cada categoría alcanzada.
- **Escudo de racha:** un token protege la racha de una categoría si se falla un día.
- **Tokens:** 1 por día perfecto (las 4 metas), +3 por semana perfecta, +5 por cada reset de nivel.
- **Evento permitido (comida libre):** se puede gastar un token de forma planificada, aunque ese día se haya cargado todo, por ejemplo para ir a un bar o a un asado. Cubre los extras de ese día (no restan XP) y mantiene la racha de alimentación aunque no se cumpla la meta de comidas. Es el mismo premio que la "comida libre" y cuesta 3 tokens (decidido por el usuario).
- **Límite de uso del evento permitido (decidido por el usuario):** el límite es sobre todo para alimentación, para evitar farmear tokens y abusar de ellos. Se aplica solo un descanso de 7 días: no se puede usar otro evento permitido hasta pasados 7 días desde el último uso. El escudo de racha y el día libre no tienen límite propio, solo el costo en tokens.
- **Costos de premios (aprobados):** evento permitido 3 tokens, escudo de racha 4 tokens, día libre 7 tokens.
- **Animación de racha perdida (pedido del usuario, se implementa en la fase 4):** cuando se pierde una racha, un agujero negro "absorbe" el número de la racha y lo deja en cero. Por definir: en qué momento se dispara (por ejemplo al abrir la app tras el día fallado), si aplica a cada categoría por separado, y cómo se comporta si un escudo de racha protege la racha.

### Reglas de la fase 4 decididas por el usuario

- **Cálculo del XP:** se recalcula siempre a partir de los registros. Si se edita o borra un registro, el XP se ajusta solo, y cargar un día anterior también suma.
- **Semana perfecta:** semana calendario de lunes a domingo con las 4 metas cumplidas los 7 días. El premio de +3 tokens se da al terminar el domingo.
- **Día libre (7 tokens):** congela todas las rachas ese día. No hay que cumplir metas y no se pierde ninguna racha, pero tampoco se suma XP de metas.
- **Bonus por categoría:** +5% por categoría sobre todo el XP ganado (hierro +0%, cobre +5%, bronce +10%, y así hasta rubí +35%).
- **Categorías, de menor a mayor:** Hierro, Cobre, Bronce, Plata, Oro, Diamante, Esmeralda, Rubí. Se sube de categoría cada 5 resets.
- **Escudo de racha:** automático, pero con aviso para que el usuario pueda decidir. Si no hace nada, se aplica solo. La forma del aviso está por definir (ver bitácora).
- **Animaciones:** al sumar XP, al cumplir la meta del día, al subir de nivel, al hacer reset y al cambiar de categoría, además del agujero negro al perder una racha.
- **Pantallas:** barra compacta de nivel y XP arriba en Hoy, y una cuarta pestaña "Perfil" con el detalle, rachas, tokens y premios.

- **Aviso del escudo (decidido):** al abrir la app, si un día falló y hay tokens, el escudo ya se aplicó y se muestra un aviso con un botón "Deshacer" para dejar perder la racha. Si no se hace nada, queda aplicado. No hay notificaciones push, porque exigirían un servicio externo.
- **Agujero negro (decidido):** se muestra la primera vez que se abre la app después del día fallado, una sola vez por racha perdida, y el número queda en cero.
- **Temática espacial (pedido del usuario):** la app debe tener una temática espacial, con más "onda" y efectos de espacio (animaciones y similares), porque el diseño actual le resulta sobrio. Esto se debe equilibrar con el requisito original de poco ruido visual y facilidad de uso. Detalle por definir (ver bitácora).

- **Cosmos con nebulosas, mucho movimiento, junto con la gamificación (decidido por el usuario):** fondos oscuros con degradados violeta, azul y rosa, estrellas y brillos, con movimiento permanente.
- **Modo tranquilo (pedido del usuario):** un interruptor para apagar los efectos y pasar a algo más calmo, por ejemplo con poca batería. Con los efectos apagados el fondo queda quieto, sin animaciones, y las celebraciones y el agujero negro se reemplazan por avisos simples sin movimiento. Se guarda como ajuste.

### Decisiones de la fase 5 (usuario)

- **Exportación:** PDF por día (cada día con sus 4 comidas, la hora de cada una y los extras con su comida asociada). El Excel tiene dos hojas: una por día y otra con todos los registros. Solo alimentación.
- **Rangos:** atajos de los últimos 7, 14 y 30 días (contando hasta hoy) y un selector personalizado desde/hasta.
- **Excel:** librería `write-excel-file`, en lugar de `xlsx`, que tiene vulnerabilidades conocidas en npm.
- **Restaurar un backup:** pregunta cada vez si reemplazar todo o combinar.
- **Ubicación:** dentro de Ajustes, con secciones (preferencias, exportar para la nutricionista, backup). La app sigue con 4 pestañas.
- **Recordatorio de backup:** cartel discreto en la pantalla Hoy cuando pasaron 7 días, con un botón que lleva al backup, y se puede descartar por hoy.

## Pendientes de definir

- XP por cada acción, bonos por metas y rachas.
- Resta de XP por extra.
- Niveles: cantidad, nombres y curva.
- Premios canjeables y su costo.
- Confirmación de librerías (Pinia, Dexie, jsPDF, SheetJS, Vitest).
- Creación del repositorio remoto en GitHub.


## Fase 7 en adelante: hábitos editables, medicación y gastos

Pedido del usuario (2026-12-17) y decisiones tomadas:

- **Hábitos editables (fase 7):** en Hoy, botón "Editar hábitos". Alimentación y Agua fijos; los demás se renombran, cambian de meta y de opciones, se agregan y se quitan. Al cambiar la meta rige desde hoy (los días pasados conservan la suya). Al quitar un hábito se conserva el historial y el XP ganado; un hábito nuevo empieza con racha 0. Cargas con XP por día: 1 por defecto, editable de 1 a 4 (caminata 1, piano 2). Caminata y piano pasan a la tabla `minutos` (campo `habitoId`) con migración automática de la base y de los backups viejos.
- **Medicación (fase 8, hecha):** medicamentos con nombre, dosis y nota opcionales, horarios y días de la semana. Una tarjeta "Medicación" en Hoy ("2 de 3 tomas") abre la hoja con las tomas del día; "Tomada" guarda la hora actual, que se puede corregir o deshacer, y también se cargan días anteriores. Cambiar horarios o días rige desde hoy y quitar un medicamento conserva las tomas ya registradas. Solo registro: no suma XP ni entra en rachas ni en el día perfecto. Tablas `medicamentos` y `tomas`, incluidas en el backup (formato versión 3).
- **Gestor de gastos (fases 9 en adelante):** portar todo el gestor actual (Google Apps Script) a la app, en etapas: base y carga, tarjetas y fijos, simulador y deuda. Va en una quinta pestaña "Gastos" con su propio menú interno. Los datos se cargan desde el celular con el Excel de Google Sheets; sin archivo, el gestor arranca en blanco y se configura a mano. Los gastos quedan fuera del backup de hábitos y tienen backup propio. El estilo es el mismo de la app. La carpeta `GestorGastosV2/` del usuario tiene datos financieros reales: está en `.gitignore` y nunca se sube al repositorio.
- **Gastos, fase 9 (hecha): base y carga.** Quinta pestaña "Gastos" en la barra, con botón "‹ Hábitos" para volver y un menú interno (Hoy, Cargar, Datos; las próximas fases suman Mi mes, Fijos, Tarjetas, Simular y Deuda). Los cálculos del gestor original están portados a `src/gastos/logica.js` (funciones puras, comprobadas contra el original). Los datos viven en una base aparte (`appGastos`, con una tabla por hoja: Config, Tarjetas, Resumenes, Cuotas, Movimientos, CambiosFijos, Fijos). Sin datos, el gestor arranca en blanco. En Datos se carga el Excel de Google Sheets (se lee con `read-excel-file`, en el teléfono, y pide confirmar antes de reemplazar todo), se hace y restaura el backup propio de gastos (`appHabitos-gastos`, versión 1), se ajustan tipo de cambio y plata para comida y se borra todo. En Hoy se ven la plata para comida, el próximo vencimiento, la deuda, avisos, lo previsto sin registrar y atajos; en Cargar se registran gastos (con medio de pago, categoría y cuotas), ingresos y pagos de tarjeta. Todavía no se pueden crear tarjetas a mano (llega en la fase 10, con Tarjetas y Fijos); sin Excel, solo se cargan gastos en efectivo, débito y billetera.
- **Gastos, fase 10 (hecha): Mi mes, Fijos y Tarjetas.** El menú suma tres secciones. Mi mes: plata disponible del mes con su desglose (sobrante anterior, ingresos, gastado, fijos, comida y pago de tarjetas), gastado por categoría y la lista de lo cargado, que se puede borrar; se navega de mes en mes. Fijos: ingresos y gastos fijos con el monto vigente del mes, alta, edición (nombre, tipo, medio, categoría, nota, activo) y cambio de monto desde un mes (o solo para ese mes). Tarjetas: deuda, resúmenes recientes (reales o estimados), carga o corrección de un resumen real (fechas, totales en pesos y dólares, mínimo, pago previsto), edición de la tarjeta y alta a mano con formulario completo (nombre, TEM, IVA, día de cierre y de vencimiento, pago previsto y consumo estimado; TEM e IVA se escriben en porcentaje). Pendiente: Simular y Deuda (fase 11).
- **Gastos, fase 11 (hecha): Simular y Deuda.** Simular: por tarjeta y mes, el máximo que se puede pagar a partir de ingresos, aguinaldo, gastos sin tarjeta y compras nuevas (lo que no se escribe lo propone el cálculo), cuánto sobra o falta, lo que queda debiendo, el próximo resumen estimado y un botón para guardar ese monto como pago previsto. Deuda: deuda de hoy y mes estimado sin deuda, gráfico mes a mes con detalle al tocar cada mes, elección entre guardar lo que sobra o adelantar cuotas, ahorro acumulado, lista de cuotas por pagar, y cambios de sueldo y de compras con tarjeta que recalculan la proyección. Con esto el gestor queda completo respecto del original.
- **Peso (fase 12, hecha):** tarjeta «Peso» en Hoy con el último peso; al tocarla se abre una hoja para cargar un pesaje (kilos con un decimal, fecha y hora actuales y editables), un gráfico de línea y la lista con la diferencia respecto del pesaje anterior, corrección de fecha y borrado. Solo registro: sin XP ni rachas. Tabla `pesos` (base versión 7), incluida en el backup (formato versión 4). En Ajustes → exportación, el tilde «Incluir peso» (apagado por defecto) suma al PDF una sección «Peso» y al Excel una hoja «Peso» con los pesajes del rango y su diferencia.
- **Gastos, modo simple (fase 13, hecha):** para compartir la app sin la información de deuda, las funciones de deuda están apagadas por defecto y se habilitan solo al cargar un Excel de gastos (se guarda la marca `modoDeuda` en Config, que el backup de gastos conserva). Sin la marca se ocultan: las secciones Simular y Deuda, la tarjeta «Deuda de tarjetas» y el próximo vencimiento en Hoy, los avisos de resúmenes y de pago previsto, el tipo «Pago de tarjeta» en Cargar, el sobrante del mes anterior y el pago de tarjetas en Mi mes (la plata del mes se calcula sin arrastrar nada y descuenta solo las cuotas y compras con tarjeta del mes), y en Tarjetas los saldos, intereses, resúmenes y plan de pago. Tarjetas queda para cargar compras en cuotas: se crea con nombre y días de cierre y vencimiento, y muestra las cuotas del próximo resumen y las cuotas pendientes.

- **Gastos, rediseño de estilo (iteración 19, hecha):** la pestaña Gastos se parece al gestor original, con el tema espacial. Al entrar, la barra de abajo pasa a ser la propia de Gastos (Hoy, Cargar, Mi mes, Deuda —solo con Excel— y Más); «Más» reúne Fijos, Tarjetas, Simular (solo con Excel) y Datos, con un botón «Volver a hábitos». Mi mes tiene secciones desplegables (Mis gastos, Entra, Sale, Gastos fijos y Suscripciones con ✅ pagado, Mi margen, En qué se fue). Los ingresos (sueldo, aguinaldo...) se cambian desde Mi mes → Entra, y los fijos desde Más → Fijos, eligiendo el mes y si el cambio rige «solo en ese mes» o «desde ese mes en adelante»; nunca se modifican meses anteriores. Simular pasó a una sola cuenta en lenguaje simple («¿Cuánto puedo pagar de la tarjeta?»). Cargar usa botones para categoría y medio de pago. Estilos compartidos en `src/styles/gastos.css`.
