# appHabitos

App web (PWA) personal para llevar hábitos diarios con gamificación tipo RPG. Está pensada para usarse desde un iPhone 15 Plus, agregada a la pantalla de inicio de Safari, sin instalar una app nativa.

## Estado

Fases 1 a 13 hechas (la 13 es el modo simple de gastos; la 12 es el registro de peso; de la 9 a la 11, el gestor de gastos completo: carga, Mi mes, Fijos, Tarjetas, Simular y Deuda): registro de hábitos, historial, edición, ajustes, gamificación (XP, niveles, rachas, tokens), temática espacial, exportación a PDF y Excel, y backup con recordatorio. Ícono de agujero negro tragando una estrella (`public/icono.svg`; los PNG se regeneran con `scripts/generar-iconos.sh`, solo macOS). Ver `docs/PLAN.md` para el plan y `docs/BITACORA.md` para el historial de iteraciones.

## Hábitos

- Alimentación: 4 comidas diarias y extras.
- Agua: mínimo 2 L por día.
- Caminata y Piano (por defecto, 30 min por día): son hábitos editables. Desde Hoy → "Editar hábitos" se renombran, se cambia la meta, se agregan o se quitan. Alimentación y Agua son fijos.
- Medicación: medicamentos con dosis, horarios y días de la semana; en Hoy se marca cada toma con su hora real (solo registro, sin XP).

## Gastos

La pestaña "Gastos" es un gestor de gastos con su propia barra inferior (Hoy, Cargar, Mi mes, Deuda y Más). Sus datos no vienen con la app: se cargan desde el teléfono con el Excel de Google Sheets (Datos → Elegir Excel) o se empieza en blanco. Viven en una base aparte de la de hábitos, con backup y borrado propios. Las funciones de deuda (Simular, Deuda, arrastres y saldos de tarjeta) están ocultas hasta cargar un Excel de gastos; sin Excel queda un gestor simple con cuotas. Cálculos en `src/gastos/logica.js`, pantallas en `src/components/gastos/`, datos de prueba inventados en `tests/datosGastos.js`.

## Tecnología

Vue 3, Vite, PWA, IndexedDB. Hosting en GitHub Pages. Detalle completo en `CLAUDE.md` y `docs/PLAN.md`.

## Instalación, ejecución y tests

Requiere Node.js 22 o superior.

```bash
npm install            # instala dependencias
npm run dev            # servidor de desarrollo
npm test               # tests unitarios
npm run test:coverage  # tests con coverage (falla si baja del 70%)
npm run build          # build de producción en dist/
```

Los tests están junto al código, como `*.spec.js`. El umbral de coverage (70% en líneas, funciones, ramas y sentencias) está en `vite.config.js`.

## Despliegue

Lo hace `.github/workflows/deploy.yml` al subir cambios a `main`. Antes de la primera vez hay que crear el repositorio en GitHub y elegir Settings > Pages > Source = "GitHub Actions". La ruta base se toma del nombre del repositorio mediante `VITE_BASE`.

## Flujo de ramas

`main` (estable) y `develop` (integración). Las ramas de trabajo salen de `develop` y vuelven a `develop`. Detalle en `CLAUDE.md`.

## Documentación

- `CLAUDE.md`: reglas de trabajo y decisiones.
- `docs/PLAN.md`: plan, arquitectura y fases.
- `docs/BITACORA.md`: registro de cada iteración.
