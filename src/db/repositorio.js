import { fechaDe } from '../utils/fecha.js'

/**
 * Crea las operaciones básicas sobre una tabla de registros.
 * @param {import('dexie').Dexie} db
 * @param {'comidas'|'extras'|'agua'|'minutos'|'tomas'|'pesos'} tabla
 */
export function crearRepositorio(db, tabla) {
  return {
    /** Agrega un registro; calcula `fecha` a partir de `fechaHora`. */
    agregar(datos) {
      return db[tabla].add({ ...datos, fecha: fechaDe(datos.fechaHora) })
    },
    /** Lista los registros de un día, ordenados por hora. */
    listarPorFecha(fecha) {
      return db[tabla].where('fecha').equals(fecha).sortBy('fechaHora')
    },
    /** Lista los registros entre dos días (AAAA-MM-DD), ambos incluidos. */
    listarEntre(desde, hasta) {
      return db[tabla].where('fecha').between(desde, hasta, true, true).toArray()
    },
    /** Lista todos los registros. */
    listarTodos() {
      return db[tabla].toArray()
    },
    /** Actualiza campos de un registro; recalcula `fecha` si cambia `fechaHora`. */
    actualizar(id, cambios) {
      const c = cambios.fechaHora ? { ...cambios, fecha: fechaDe(cambios.fechaHora) } : cambios
      return db[tabla].update(id, c)
    },
    /** Elimina un registro. */
    eliminar(id) {
      return db[tabla].delete(id)
    }
  }
}
