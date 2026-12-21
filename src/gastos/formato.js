const PESOS = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const DOLARES = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/**
 * Importe en pesos, sin decimales: "$ 1.234" (con signo menos si es negativo).
 * @param {number} n
 * @returns {string}
 */
export function pesos(n) {
  const v = Math.round(Number(n) || 0)
  return `${v < 0 ? '-' : ''}$ ${PESOS.format(Math.abs(v))}`
}

/**
 * Importe en su moneda: "$ 1.234" o "US$ 20".
 * @param {number} monto
 * @param {'ARS'|'USD'} moneda
 * @returns {string}
 */
export function importe(monto, moneda) {
  return moneda === 'USD' ? `US$ ${DOLARES.format(Number(monto) || 0)}` : pesos(monto)
}

/**
 * Mes con nombre: "diciembre 2026".
 * @param {string} ym AAAA-MM
 * @returns {string}
 */
export function mesLargo(ym) {
  return `${MESES[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`
}

/**
 * Fecha corta: "05/03".
 * @param {string} fecha AAAA-MM-DD
 * @returns {string}
 */
export function diaMes(fecha) {
  return `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`
}

const ICONOS = {
  Supermercado: '🛒', 'Comida y delivery': '🍔', Transporte: '🚌', Compras: '🛍️', Suscripciones: '📺', Salud: '💊',
  Mascotas: '🐾', Educación: '📚', Hogar: '🏠', Servicios: '💡', Ocio: '🎮', Otros: '📦'
}

/**
 * Emoji de una categoría de gasto (📦 si no se conoce).
 * @param {string} categoria
 * @returns {string}
 */
export function iconoCategoria(categoria) {
  return ICONOS[categoria] ?? '📦'
}
