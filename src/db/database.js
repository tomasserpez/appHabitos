import Dexie from 'dexie'

/**
 * Base de datos local (IndexedDB). Las tablas se amplían en las próximas fases.
 * @returns {Dexie}
 */
export function crearDB(nombre = 'appHabitos') {
  const db = new Dexie(nombre)
  db.version(1).stores({
    config: 'clave'
  })
  return db
}
