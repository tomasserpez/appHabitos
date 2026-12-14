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

- **Carga:** cada entrada registrada suma 100 XP.
- **Hito completado (meta diaria de una categoría):** suma 500 XP.
- **Racha por categoría:** 100 XP el primer día, más 25 XP por cada día consecutivo, hasta un tope de 300 XP.
- **Extra (golosina u otro):** resta 70 XP.
- **Niveles:** del 1 al 100, cada nivel pide 1000 XP. Al llegar al nivel 100 hay un "reset" que suma 1 a un contador de resets.
- **Categorías:** cada 5 resets se sube de categoría, con nombres de piedras y metales de menor a mayor valor (ejemplo del usuario: hierro, cobre, bronce, plata, oro, diamante, esmeralda, rubí). Cada categoría suma un bonus semanal de 300 XP.
- **Premios:** no se canjean con XP sino con una moneda o token que se gana por rachas y hitos completados. Ejemplos del usuario: una comida permitida o un día libre.

Ver el análisis de balance en la iteración 3 de `docs/BITACORA.md`.

### Ajustes de balance decididos por el usuario

- **Racha:** una por categoría (comidas, agua, caminata, piano). Se suma solo los días que se cumple la meta de esa categoría.
- **Límite de XP por carga:** cada categoría da XP de carga hasta un máximo de cargas por día, para evitar farmear. El hito sigue dando 500 XP. Máximos de cargas con XP por día (aprobados): 4 en comidas, 4 en agua, 1 en caminata y 2 en piano.
- **Extra:** resta 200 XP (reemplaza los 70 XP provisionales). Nunca baja de nivel, solo el XP del nivel actual.
- **Bonus por categoría:** en porcentaje de XP (reemplaza los 300 XP fijos semanales). Porcentaje aprobado: +5% de XP por cada categoría alcanzada.
- **Escudo de racha:** un token protege la racha de una categoría si se falla un día.
- **Tokens:** 1 por día perfecto (las 4 metas), +3 por semana perfecta, +5 por cada reset de nivel.
- **Evento permitido (comida libre):** se puede gastar un token de forma planificada, aunque ese día se haya cargado todo, por ejemplo para ir a un bar o a un asado. Cubre los extras de ese día (no restan XP) y mantiene la racha de alimentación aunque no se cumpla la meta de comidas. Es el mismo premio que la "comida libre" y cuesta 3 tokens (decidido por el usuario).
- **Límite de uso del evento permitido (decidido por el usuario):** el límite es sobre todo para alimentación, para evitar farmear tokens y abusar de ellos. Se aplica solo un descanso de 7 días: no se puede usar otro evento permitido hasta pasados 7 días desde el último uso. El escudo de racha y el día libre no tienen límite propio, solo el costo en tokens.
- **Costos de premios (aprobados):** evento permitido 3 tokens, escudo de racha 4 tokens, día libre 7 tokens.
- **Animación de racha perdida (pedido del usuario, se implementa en la fase 4):** cuando se pierde una racha, un agujero negro "absorbe" el número de la racha y lo deja en cero. Por definir: en qué momento se dispara (por ejemplo al abrir la app tras el día fallado), si aplica a cada categoría por separado, y cómo se comporta si un escudo de racha protege la racha.

## Pendientes de definir

- XP por cada acción, bonos por metas y rachas.
- Resta de XP por extra.
- Niveles: cantidad, nombres y curva.
- Premios canjeables y su costo.
- Confirmación de librerías (Pinia, Dexie, jsPDF, SheetJS, Vitest).
- Creación del repositorio remoto en GitHub.
