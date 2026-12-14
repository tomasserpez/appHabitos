import { aDate } from './fecha.js'

const pad = (n) => String(n).padStart(2, '0')

/**
 * Celdas de la grilla de un mes, con semana de lunes a domingo.
 * Los lugares antes del día 1 son null.
 * @param {number} anio
 * @param {number} mes Mes de 1 a 12.
 * @returns {Array<string|null>} Fechas AAAA-MM-DD o null.
 */
export function celdasMes(anio, mes) {
  const primero = aDate(`${anio}-${pad(mes)}-01`)
  const huecos = (primero.getDay() + 6) % 7
  const diasEnMes = new Date(anio, mes, 0).getDate()
  const celdas = Array(huecos).fill(null)
  for (let d = 1; d <= diasEnMes; d++) celdas.push(`${anio}-${pad(mes)}-${pad(d)}`)
  return celdas
}

/**
 * Suma meses a un par año/mes.
 * @param {{anio:number, mes:number}} ym
 * @param {number} delta
 * @returns {{anio:number, mes:number}}
 */
export function sumarMeses({ anio, mes }, delta) {
  const total = anio * 12 + (mes - 1) + delta
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 }
}

/**
 * Nombre legible del mes, por ejemplo "diciembre de 2026".
 * @param {number} anio
 * @param {number} mes
 * @returns {string}
 */
export function nombreMes(anio, mes) {
  return aDate(`${anio}-${pad(mes)}-01`).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

/**
 * Primer y último día del mes como AAAA-MM-DD.
 * @param {number} anio
 * @param {number} mes
 * @returns {{desde:string, hasta:string}}
 */
export function rangoMes(anio, mes) {
  const ultimo = new Date(anio, mes, 0).getDate()
  return { desde: `${anio}-${pad(mes)}-01`, hasta: `${anio}-${pad(mes)}-${pad(ultimo)}` }
}
