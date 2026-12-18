import readXlsxFile from 'read-excel-file/universal-single-thread'
import { COLUMNAS_NUMERICAS, ESQUEMA } from './logica.js'

const CON_MES = /periodo|mes|soloMes|fijosDesde|^desde$/i

function dos(n) { return String(n).padStart(2, '0') }

/**
 * Convierte una celda a lo que espera el gestor. Las fechas que el Excel guardó
 * como fecha vuelven a texto (se suman 12 horas para que una diferencia de zona
 * horaria no corra el día).
 * @param {*} v Valor de la celda.
 * @param {string} columna
 * @returns {string|number}
 */
export function valorDeCelda(v, columna) {
  if (v === null || v === undefined || v === '') return ''
  if (v instanceof Date) {
    const d = new Date(v.getTime() + 12 * 60 * 60 * 1000)
    const mes = `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}`
    return CON_MES.test(columna) ? mes : `${mes}-${dos(d.getUTCDate())}`
  }
  if (COLUMNAS_NUMERICAS.includes(columna)) {
    const n = Number(v)
    return Number.isFinite(n) ? n : ''
  }
  if (columna === 'valor' || columna === 'plan') return typeof v === 'number' ? v : String(v)
  return String(v)
}

/**
 * Arma el objeto `db` a partir de las hojas leídas de un Excel. Reconoce las
 * hojas por nombre (sin importar mayúsculas) y las columnas por su título; lo
 * que no sea del gestor (por ejemplo "libro_unico") se ignora.
 * @param {Array<{sheet:string, data:Array<Array<*>>}>} hojas
 * @returns {object} Objeto `db`.
 * @throws {Error} Si ninguna hoja es del gestor de gastos.
 */
export function tablasDeHojas(hojas) {
  const db = {}
  for (const tabla of Object.keys(ESQUEMA)) {
    const hoja = hojas.find((h) => h.sheet.trim().toLowerCase() === tabla.toLowerCase())
    if (!hoja) continue
    const [titulos = [], ...filas] = hoja.data
    const posicion = Object.fromEntries(titulos.map((t, i) => [String(t ?? '').trim(), i]))
    const faltan = ESQUEMA[tabla].filter((c) => posicion[c] === undefined)
    if (faltan.length) throw new Error(`En la hoja ${tabla} faltan las columnas: ${faltan.join(', ')}.`)
    db[tabla] = filas
      .filter((f) => f[posicion[ESQUEMA[tabla][0]]] !== null && f[posicion[ESQUEMA[tabla][0]]] !== undefined && f[posicion[ESQUEMA[tabla][0]]] !== '')
      .map((f) => Object.fromEntries(ESQUEMA[tabla].map((c) => [c, valorDeCelda(f[posicion[c]], c)])))
  }
  if (!db.Config) throw new Error('El archivo no parece el Excel del gestor de gastos: falta la hoja Config.')
  for (const tabla of Object.keys(ESQUEMA)) db[tabla] ??= []
  return db
}

/**
 * Lee el Excel del gestor de gastos (el que se baja de Google Sheets con
 * Archivo → Descargar → Excel).
 * @param {Blob|ArrayBuffer} archivo
 * @returns {Promise<object>} Objeto `db`.
 * @throws {Error} Con un mensaje para mostrar si el archivo no sirve.
 */
export async function leerExcelGastos(archivo) {
  let hojas
  try {
    hojas = await readXlsxFile(archivo)
  } catch {
    throw new Error('No pude leer el archivo. Tiene que ser un Excel (.xlsx).')
  }
  return tablasDeHojas(hojas)
}

/**
 * Cantidad de registros por tabla, para mostrar antes de reemplazar.
 * @param {object} db
 * @returns {Object<string, number>}
 */
export function resumenDeDatos(db) {
  return Object.fromEntries(Object.keys(ESQUEMA).map((t) => [t, db[t].length]))
}
