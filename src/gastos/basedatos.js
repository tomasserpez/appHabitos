import Dexie from 'dexie'
import { ESQUEMA, mesDe } from './logica.js'

/** Nombres de las tablas del gestor de gastos (las mismas hojas de la planilla original). */
export const TABLAS_GASTOS = Object.keys(ESQUEMA)

/**
 * Crea la base local del gestor de gastos. Es una base aparte de la de hábitos
 * (`appHabitos`) porque guarda datos financieros: así se puede respaldar y
 * borrar por separado. Cada tabla se identifica por `id` (Config, por `clave`).
 * @param {string} [nombre]
 * @returns {Dexie}
 */
export function crearDBGastos(nombre = 'appGastos') {
  const base = new Dexie(nombre)
  base.version(1).stores({
    Config: 'clave',
    Tarjetas: 'id',
    Resumenes: 'id',
    Cuotas: 'id',
    Movimientos: 'id',
    CambiosFijos: 'id',
    Fijos: 'id'
  })
  return base
}

/** Instancia única usada por la app. */
export const dbGastos = crearDBGastos()

/**
 * Gestor "en blanco": sin tarjetas, fijos ni movimientos. Arranca en el mes de
 * `hoy`, con reserva para comida en cero y sin tipo de cambio, para que todo se
 * defina a mano.
 * @param {string} hoy AAAA-MM-DD
 * @returns {object} Objeto `db` con una lista vacía por tabla.
 */
export function dbEnBlanco(hoy) {
  const db = Object.fromEntries(TABLAS_GASTOS.map((t) => [t, []]))
  db.Config = [
    { clave: 'inicio', valor: mesDe(hoy) },
    { clave: 'tipoCambio', valor: '' },
    { clave: 'reservaComida', valor: 0 }
  ]
  return db
}

/**
 * Lee todas las tablas en un objeto `db`.
 * @param {Dexie} base
 * @returns {Promise<object>}
 */
export async function leerTodo(base) {
  const db = {}
  for (const t of TABLAS_GASTOS) db[t] = await base[t].toArray()
  return db
}

/** Indica si la base ya tiene la configuración inicial (si no, todavía no se usó). */
export function hayDatos(db) {
  return db.Config.length > 0
}

/**
 * Guarda las tablas indicadas de `db`, reemplazando lo que había en cada una.
 * @param {Dexie} base
 * @param {object} db
 * @param {string[]} [tablas] Por defecto, todas.
 */
export async function guardarTablas(base, db, tablas = TABLAS_GASTOS) {
  await base.transaction('rw', tablas.map((t) => base[t]), async () => {
    for (const t of tablas) {
      await base[t].clear()
      await base[t].bulkPut(JSON.parse(JSON.stringify(db[t])))
    }
  })
}

/** Borra todos los datos de gastos de este teléfono. */
export async function borrarTodo(base) {
  await base.transaction('rw', TABLAS_GASTOS.map((t) => base[t]), async () => {
    for (const t of TABLAS_GASTOS) await base[t].clear()
  })
}
