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
  - Carpeta del proyecto: Se trabaja en una carpeta propia del proyecto (usuario).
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
