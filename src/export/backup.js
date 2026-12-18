/**
 * Backup y restauración de todos los datos de la app en un archivo JSON.
 */
import { HABITOS_POR_DEFECTO } from '../utils/habitos.js'

/** Tablas que se incluyen en el backup. */
export const TABLAS_BACKUP = ['comidas', 'extras', 'agua', 'minutos', 'medicamentos', 'tomas', 'pesos', 'canjes', 'config']

/** Claves de configuración que describen el backup en sí y no viajan en el archivo. */
const CLAVES_LOCALES = ['ultimoBackup', 'recordatorioDescartado']

/**
 * Versión 2: caminata y piano pasaron a la tabla `minutos` y los hábitos se guardan en la configuración.
 * Versión 3: se suman `medicamentos` y `tomas`.
 * Versión 4: se suma `pesos`. Los backups anteriores no traen las tablas nuevas y se leen igual.
 */
export const FORMATO = { app: 'appHabitos', version: 4 }

/** Convierte un backup de la versión 1 (tablas `caminatas` y `piano`) al formato actual. */
function migrarV1(backup) {
  const t = backup.tablas
  const minutos = [
    ...(t.caminatas ?? []).map(({ id: _id, tipo, ...r }) => ({
      ...r, habitoId: 'caminata', opcion: tipo === 'calle' ? 'Calle' : 'Caminadora'
    })),
    ...(t.piano ?? []).map(({ id: _id, bloque, pieza, ...r }) => ({
      ...r, habitoId: 'piano', opcion: bloque === 'hanon' ? 'Hanon (precalentamiento)' : pieza || 'Pieza'
    }))
  ]
  const { caminatas: _c, piano: _p, ...resto } = t
  const config = [...(t.config ?? [])]
  const pieza = config.find((f) => f.clave === 'piezaActual')
  if (pieza && !config.some((f) => f.clave === 'habitos')) {
    const habitos = HABITOS_POR_DEFECTO.map((h) => (h.id === 'piano' ? { ...h, opciones: [h.opciones[0], pieza.valor] } : h))
    config.push({ clave: 'habitos', valor: habitos })
  }
  return { ...backup, version: 4, tablas: { ...resto, minutos: [...(t.minutos ?? []), ...minutos], config } }
}

/**
 * Lee todas las tablas y arma el contenido del backup.
 * @param {import('dexie').Dexie} base
 * @param {Date} [ahora]
 * @returns {Promise<object>}
 */
export async function crearBackup(base, ahora = new Date()) {
  const tablas = {}
  for (const t of TABLAS_BACKUP) {
    const filas = await base[t].toArray()
    tablas[t] = t === 'config' ? filas.filter((f) => !CLAVES_LOCALES.includes(f.clave)) : filas
  }
  return { ...FORMATO, exportadoEn: ahora.toISOString(), tablas }
}

/**
 * Interpreta el texto de un archivo de backup y verifica que sea válido.
 * @param {string} texto
 * @returns {object} El backup.
 * @throws {Error} Con un mensaje para mostrar al usuario si el archivo no sirve.
 */
export function leerBackup(texto) {
  let backup
  try {
    backup = JSON.parse(texto)
  } catch {
    throw new Error('El archivo no es un backup válido.')
  }
  if (backup?.app !== FORMATO.app || !backup.tablas || typeof backup.tablas !== 'object') {
    throw new Error('El archivo no es un backup de appHabitos.')
  }
  if (backup.version > FORMATO.version) {
    throw new Error('El backup es de una versión más nueva de la app.')
  }
  for (const t of [...TABLAS_BACKUP, 'caminatas', 'piano']) {
    if (backup.tablas[t] !== undefined && !Array.isArray(backup.tablas[t])) {
      throw new Error(`El backup está dañado (tabla ${t}).`)
    }
  }
  return backup.version < 2 ? migrarV1(backup) : backup
}

/**
 * Cantidad de registros de cada tabla del backup, para mostrar antes de restaurar.
 * @param {object} backup
 * @returns {Object<string, number>}
 */
export function resumenBackup(backup) {
  return Object.fromEntries(TABLAS_BACKUP.map((t) => [t, (backup.tablas[t] ?? []).length]))
}

const sinId = (fila) => {
  const { id: _id, ...resto } = fila
  return JSON.stringify(Object.entries(resto).sort(([a], [b]) => a.localeCompare(b)))
}

/**
 * Restaura un backup.
 * - `reemplazar`: borra lo que hay y deja exactamente lo del archivo.
 * - `combinar`: agrega lo del archivo sin duplicar lo que ya existe (compara
 *   el contenido sin el id) y sin pisar la configuración actual.
 * @param {import('dexie').Dexie} base
 * @param {object} backup Backup ya validado con `leerBackup`.
 * @param {'reemplazar'|'combinar'} modo
 * @returns {Promise<Object<string, number>>} Cantidad de filas agregadas por tabla.
 */
export async function restaurarBackup(base, backup, modo) {
  const agregadas = {}
  await base.transaction('rw', TABLAS_BACKUP.map((t) => base[t]), async () => {
    for (const t of TABLAS_BACKUP) {
      const filas = backup.tablas[t] ?? []
      if (modo === 'reemplazar') {
        const locales = t === 'config' ? await base.config.where('clave').anyOf(CLAVES_LOCALES).toArray() : []
        await base[t].clear()
        await base[t].bulkAdd(filas)
        if (locales.length) await base.config.bulkPut(locales)
        agregadas[t] = filas.length
      } else if (t === 'config') {
        const claves = new Set((await base.config.toArray()).map((f) => f.clave))
        const nuevas = filas.filter((f) => !claves.has(f.clave))
        await base.config.bulkAdd(nuevas)
        agregadas[t] = nuevas.length
      } else {
        const existentes = new Set((await base[t].toArray()).map(sinId))
        const nuevas = filas.filter((f) => !existentes.has(sinId(f))).map(({ id: _id, ...resto }) => resto)
        await base[t].bulkAdd(nuevas)
        agregadas[t] = nuevas.length
      }
    }
  })
  return agregadas
}
