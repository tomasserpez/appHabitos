import { ESQUEMA } from './logica.js'

/** Formato del backup propio del gestor de gastos (separado del de hábitos). */
export const FORMATO_GASTOS = { app: 'appHabitos-gastos', version: 1 }

/**
 * Arma el contenido del backup de gastos.
 * @param {object} db
 * @param {Date} [ahora]
 * @returns {object}
 */
export function crearBackupGastos(db, ahora = new Date()) {
  return { ...FORMATO_GASTOS, exportadoEn: ahora.toISOString(), tablas: JSON.parse(JSON.stringify(db)) }
}

/**
 * Interpreta el texto de un backup de gastos.
 * @param {string} texto
 * @returns {object} El `db` que contiene.
 * @throws {Error} Con un mensaje para mostrar si no sirve.
 */
export function leerBackupGastos(texto) {
  let backup
  try {
    backup = JSON.parse(texto)
  } catch {
    throw new Error('El archivo no es un backup válido.')
  }
  if (backup?.app !== FORMATO_GASTOS.app || !backup.tablas) {
    throw new Error('El archivo no es un backup del gestor de gastos.')
  }
  if (backup.version > FORMATO_GASTOS.version) {
    throw new Error('El backup es de una versión más nueva de la app.')
  }
  const db = {}
  for (const t of Object.keys(ESQUEMA)) {
    if (!Array.isArray(backup.tablas[t])) throw new Error(`El backup está dañado (tabla ${t}).`)
    db[t] = backup.tablas[t]
  }
  return db
}
