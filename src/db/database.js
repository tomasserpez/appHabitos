import Dexie from 'dexie'
import { HABITOS_POR_DEFECTO } from '../utils/habitos.js'

/**
 * Crea la base de datos local (IndexedDB) con sus tablas.
 * Los hábitos de minutos (caminata, piano y los que agregue el usuario) comparten
 * la tabla `minutos`; la medicación usa `medicamentos` (qué se toma y cuándo) y `tomas` (lo tomado). Cada registro guarda `fechaHora` (AAAA-MM-DDTHH:mm, hora local) y `fecha`
 * (AAAA-MM-DD, indexada) para consultar por día.
 * @param {string} [nombre]
 * @returns {Dexie}
 */
export function crearDB(nombre = 'appHabitos') {
  const db = new Dexie(nombre)
  db.version(1).stores({ config: 'clave' })
  db.version(2).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    caminatas: '++id, fecha',
    piano: '++id, fecha'
  })
  db.version(3).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    caminatas: '++id, fecha',
    piano: '++id, fecha',
    canjes: '++id, fecha, tipo'
  })
  db.version(4).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    caminatas: '++id, fecha',
    piano: '++id, fecha',
    canjes: '++id, fecha, tipo',
    minutos: '++id, fecha, habitoId'
  }).upgrade(async (tx) => {
    // Caminata y piano pasan a ser hábitos de minutos como cualquier otro.
    const caminatas = await tx.table('caminatas').toArray()
    const piano = await tx.table('piano').toArray()
    const filas = [
      ...caminatas.map(({ id: _id, tipo, ...r }) => ({
        ...r, habitoId: 'caminata', opcion: tipo === 'calle' ? 'Calle' : 'Caminadora'
      })),
      ...piano.map(({ id: _id, bloque, pieza, ...r }) => ({
        ...r, habitoId: 'piano', opcion: bloque === 'hanon' ? 'Hanon (precalentamiento)' : pieza || 'Pieza'
      }))
    ]
    await tx.table('minutos').bulkAdd(filas)
    // La pieza actual de piano pasa a ser una opción del hábito.
    const pieza = await tx.table('config').get('piezaActual')
    if (pieza) {
      const habitos = HABITOS_POR_DEFECTO.map((h) => (h.id === 'piano'
        ? { ...h, opciones: [h.opciones[0], pieza.valor] }
        : h))
      await tx.table('config').put({ clave: 'habitos', valor: habitos })
    }
  })
  db.version(5).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    caminatas: null,
    piano: null,
    canjes: '++id, fecha, tipo',
    minutos: '++id, fecha, habitoId'
  })
  db.version(6).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    canjes: '++id, fecha, tipo',
    minutos: '++id, fecha, habitoId',
    medicamentos: '++id',
    tomas: '++id, fecha, medicamentoId'
  })
  db.version(7).stores({
    config: 'clave',
    comidas: '++id, fecha, tipo',
    extras: '++id, fecha',
    agua: '++id, fecha',
    canjes: '++id, fecha, tipo',
    minutos: '++id, fecha, habitoId',
    medicamentos: '++id',
    tomas: '++id, fecha, medicamentoId',
    pesos: '++id, fecha'
  })
  return db
}

/** Instancia única usada por la app. */
export const db = crearDB()
