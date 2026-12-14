import Dexie from 'dexie'

/**
 * Crea la base de datos local (IndexedDB) con sus tablas.
 * Cada registro guarda `fechaHora` (AAAA-MM-DDTHH:mm, hora local) y `fecha`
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
  return db
}

/** Instancia única usada por la app. */
export const db = crearDB()
