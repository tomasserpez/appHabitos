# appHabitos

App web (PWA) personal para llevar hábitos: alimentación, agua, caminata y piano, con gamificación tipo RPG (XP y niveles). Se usa desde un iPhone 15 Plus, agregada a la pantalla de inicio de Safari.

## Reglas de trabajo con Claude

1. **No tomar decisiones sin preguntar.** No asumir nada. Ante cualquier decisión (tecnología, valores de XP, nombres, diseño, dependencias, estructura), preguntar al usuario antes de actuar.
2. **Responder en español.**
3. **Bitácora obligatoria.** Al final de cada iteración de trabajo, agregar una entrada en `docs/BITACORA.md` (ver formato abajo). No dejar una iteración sin registrar.
4. **Todo documentado.** Cada cambio relevante actualiza la documentación correspondiente (`README.md`, `docs/`, comentarios JSDoc en funciones públicas y composables).
5. **Tests siempre.** Todo código nuevo lleva tests unitarios. No se considera terminada una tarea si los tests fallan o el coverage cae bajo el mínimo.
6. **Acciones externas con confirmación.** Crear repositorios remotos, hacer push, publicar o desplegar requiere confirmación explícita del usuario.

## Stack (decidido)

| Tema | Decisión |
|---|---|
| Framework | Vue 3 + Vite + plugin PWA |
| Estado | Pinia (propuesto en el plan, a confirmar al implementar) |
| Datos | Solo en el iPhone, IndexedDB |
| Backup | Archivo exportable/importable con la hoja de compartir de iOS (Web Share API) |
| Recordatorio de backup | Cada 7 días |
| Hosting | GitHub Pages |
| Protección de acceso | Ninguna extra (los datos viven solo en el dispositivo) |
| Gamificación | RPG con nivel y XP |
| Exportación para la nutricionista | PDF y Excel, por rango de fechas elegible (7 días, 14 días, 1 mes, etc.) |

Pendiente de confirmar: librería de tests (se propone Vitest + Vue Test Utils, por integrarse con Vite), librería de acceso a IndexedDB (se propone Dexie), librerías de PDF/Excel (en uso: jsPDF y write-excel-file para exportar, y read-excel-file para leer el Excel de gastos; se descartó `xlsx` por vulnerabilidades conocidas en npm). No instalar ninguna sin confirmación.

## Módulos funcionales

- **Alimentación:** 4 comidas diarias (desayuno, almuerzo, merienda, cena). Cada una con texto libre y autocompletado a partir de lo ya cargado. Entradas de **extras** (golosinas u otros) que **restan XP**.
- **Agua:** meta mínima de 2 L por día. Registro con botones de vaso (tamaño configurable) y en ml libres.
- **Hábitos de minutos editables:** por defecto Caminata (30 min, opciones caminadora/calle, 1 carga con XP) y Piano (30 min, opciones Hanon y la pieza actual, 2 cargas con XP). Se pueden renombrar, cambiar de meta (rige desde hoy), cambiar las opciones, agregar y quitar desde Hoy → "Editar hábitos". Alimentación y Agua son fijos. Al quitar un hábito el historial y el XP ganado se conservan.
- **Fecha y hora:** toda entrada toma por defecto la fecha y hora actual, y es editable. Se pueden cargar días anteriores.
- **Gamificación:** XP, niveles, animaciones, canje de XP por premios definidos por el usuario.
- **Peso:** registro de pesajes en kilos con un decimal (tarjeta en Hoy, con lista, diferencia con el pesaje anterior y gráfico). Solo registro: no suma XP ni entra en rachas.
- **Exportación:** alimentación, para la nutricionista; con un tilde «Incluir peso» (apagado por defecto) se suma el peso del rango.
- **Backup/restauración:** exportar e importar todos los datos.

## Pendientes de definir con el usuario

- Valores de XP, rachas, niveles y tokens: ya hay valores provisionales en `docs/PLAN.md` (sección "Sistema de XP, niveles y premios"). Máximos de cargas con XP, bonus de +5% por categoría y costos de premios ya están aprobados. Falta confirmar la lista final de nombres de las categorías de nivel.
- Configuración de Git remoto (el usuario ya tiene cuenta de GitHub).

## Estrategia de ramas (Git)

- `main`: versión estable y desplegada. Solo recibe merges desde `develop`.
- `develop`: integración. Todas las ramas de trabajo salen de aquí y vuelven aquí.
- Ramas de trabajo (salen de `develop`): `feature/<nombre>`, `fix/<nombre>`, `docs/<nombre>`, `chore/<nombre>`.
- Nunca commitear directo en `main` ni en `develop`.
- Flujo: rama desde `develop` → tests y coverage en verde → merge a `develop` → cuando `develop` está estable → merge a `main`.
- Commits en formato Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
- No hacer commit, merge, push ni crear ramas remotas sin que el usuario lo pida o lo confirme.

## Testing

- Tests unitarios obligatorios para toda lógica nueva (cálculo de XP y niveles, validación de metas, formateo y exportación, capa de datos, componentes).
- **Coverage mínimo: 70%** (líneas, funciones, ramas y sentencias). El comando de tests debe fallar si no se alcanza.
- Los tests se ejecutan antes de cada merge a `develop`.
- Ubicación: junto al código (`*.spec.js`) o en `tests/`; se define al crear el proyecto y se documenta en el README.

## Documentación

- `README.md`: qué es el proyecto, cómo instalarlo, correrlo, testearlo y desplegarlo.
- `docs/PLAN.md`: plan del proyecto, decisiones, arquitectura y fases.
- `docs/BITACORA.md`: registro cronológico de cada iteración.
- Código: comentarios JSDoc en funciones públicas, stores y composables.
- Si una decisión cambia, actualizar `CLAUDE.md` y `docs/PLAN.md` en la misma iteración.

## Formato de la bitácora

Cada entrada de `docs/BITACORA.md` va al final, con este formato:

```
## Iteración N — AAAA-MM-DD — Título corto
- **Rama:** nombre de la rama (o "sin rama" si aún no hay repositorio)
- **Qué se hizo:** resumen
- **Decisiones tomadas (y quién las tomó):** lista
- **Archivos creados/modificados:** lista
- **Tests y coverage:** resultado, o "no aplica"
- **Pendientes / próximos pasos:** lista
```

## Estructura prevista del proyecto

```
appHabitos/
├── CLAUDE.md
├── README.md
├── docs/
│   ├── PLAN.md
│   └── BITACORA.md
└── (código Vue/Vite a crear en la fase 1)
```
