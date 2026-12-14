import { COMIDAS } from '../utils/metas.js'
import { horaDe, sumarDias } from '../utils/fecha.js'

/**
 * Rango de los últimos `n` días contando hasta hoy.
 * @param {number} n
 * @param {string} hoy AAAA-MM-DD
 * @returns {{desde:string, hasta:string}}
 */
export function ultimosDias(n, hoy) {
  return { desde: sumarDias(hoy, -(n - 1)), hasta: hoy }
}

/**
 * Lee la alimentación (comidas y extras) entre dos días, ambos incluidos.
 * @param {import('dexie').Dexie} base
 * @param {string} desde AAAA-MM-DD
 * @param {string} hasta AAAA-MM-DD
 * @returns {Promise<{comidas:Array, extras:Array}>}
 */
export async function leerAlimentacion(base, desde, hasta) {
  const [comidas, extras] = await Promise.all([
    base.comidas.where('fecha').between(desde, hasta, true, true).toArray(),
    base.extras.where('fecha').between(desde, hasta, true, true).toArray()
  ])
  return { comidas, extras }
}

const porHora = (a, b) => a.fechaHora.localeCompare(b.fechaHora)

/**
 * Agrupa la alimentación por día, incluyendo los días sin registros para que
 * se vean los huecos.
 * @param {{comidas:Array, extras:Array}} datos
 * @param {string} desde
 * @param {string} hasta
 * @returns {Array<{fecha:string, comidas:Object<string, Array<{hora:string, descripcion:string}>>, extras:Array<{hora:string, descripcion:string, comida:string|null}>}>}
 */
export function armarDias({ comidas, extras }, desde, hasta) {
  const dias = []
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) {
    const porTipo = Object.fromEntries(COMIDAS.map((t) => [t, []]))
    for (const c of comidas.filter((x) => x.fecha === f).sort(porHora)) {
      porTipo[c.tipo]?.push({ hora: horaDe(c.fechaHora), descripcion: c.descripcion })
    }
    const delDia = extras
      .filter((x) => x.fecha === f)
      .sort(porHora)
      .map((x) => ({ hora: horaDe(x.fechaHora), descripcion: x.descripcion, comida: x.comida ?? null }))
    dias.push({ fecha: f, comidas: porTipo, extras: delDia })
  }
  return dias
}

/**
 * Lista plana de registros (comidas y extras) ordenada por fecha y hora.
 * @param {{comidas:Array, extras:Array}} datos
 * @returns {Array<{fecha:string, hora:string, tipo:'Comida'|'Extra', comida:string, descripcion:string}>}
 */
export function armarRegistros({ comidas, extras }) {
  return [
    ...comidas.map((c) => ({ ...c, esExtra: false })),
    ...extras.map((e) => ({ ...e, esExtra: true }))
  ]
    .sort(porHora)
    .map((r) => ({
      fecha: r.fecha,
      hora: horaDe(r.fechaHora),
      tipo: r.esExtra ? 'Extra' : 'Comida',
      comida: (r.esExtra ? r.comida : r.tipo) ?? '',
      descripcion: r.descripcion
    }))
}

/** Nombre del archivo de exportación, por ejemplo "alimentacion_2026-12-01_a_2026-12-14.pdf". */
export function nombreArchivo(desde, hasta, extension) {
  return `alimentacion_${desde}_a_${hasta}.${extension}`
}
