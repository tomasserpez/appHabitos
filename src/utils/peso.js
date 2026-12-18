/** Peso mínimo y máximo aceptados, en kilos. */
export const PESO_MIN = 20
export const PESO_MAX = 400

/**
 * Interpreta un peso escrito por el usuario ("78,4" o "78.4") y lo redondea a un decimal.
 * @param {string|number} texto
 * @returns {number|null} Kilos, o null si no es un peso válido.
 */
export function leerPeso(texto) {
  const n = Number(String(texto).trim().replace(',', '.'))
  if (!Number.isFinite(n) || n < PESO_MIN || n > PESO_MAX) return null
  return Math.round(n * 10) / 10
}

/**
 * Peso con coma decimal y unidad: "78,4 kg".
 * @param {number} kg
 * @returns {string}
 */
export function formatearKg(kg) {
  return `${(Math.round(kg * 10) / 10).toFixed(1).replace('.', ',')} kg`
}

/**
 * Diferencia con signo respecto del pesaje anterior: "+0,3 kg", "−1,2 kg" o "= igual".
 * @param {number|null} diferencia
 * @returns {string}
 */
export function formatearDiferencia(diferencia) {
  if (diferencia === null) return ''
  if (Math.abs(diferencia) < 0.05) return 'igual'
  return `${diferencia > 0 ? '+' : '−'}${Math.abs(diferencia).toFixed(1).replace('.', ',')} kg`
}

/**
 * Ordena los pesajes del más nuevo al más viejo y calcula la diferencia con el pesaje anterior.
 * @param {Array<{id:number, fechaHora:string, kg:number}>} pesos
 * @returns {Array<{id:number, fecha:string, fechaHora:string, kg:number, diferencia:number|null}>}
 */
export function armarHistorialPeso(pesos) {
  const asc = [...pesos].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
  return asc
    .map((p, i) => ({ ...p, diferencia: i ? Math.round((p.kg - asc[i - 1].kg) * 10) / 10 : null }))
    .reverse()
}

/**
 * Puntos para dibujar la evolución como línea, del más viejo al más nuevo.
 * Cada eje se ajusta al rango de los datos, con un margen para que la línea no toque el borde.
 * @param {Array<{fechaHora:string, kg:number}>} pesos
 * @param {number} ancho
 * @param {number} alto
 * @returns {Array<{x:number, y:number, kg:number, fechaHora:string}>}
 */
export function puntosGrafico(pesos, ancho, alto) {
  const asc = [...pesos].sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
  if (!asc.length) return []
  const margen = 12
  const kgs = asc.map((p) => p.kg)
  const min = Math.min(...kgs)
  const max = Math.max(...kgs)
  const rango = max - min || 1
  return asc.map((p, i) => ({
    x: asc.length === 1 ? ancho / 2 : margen + (i * (ancho - 2 * margen)) / (asc.length - 1),
    y: max === min ? alto / 2 : margen + ((max - p.kg) * (alto - 2 * margen)) / rango,
    kg: p.kg,
    fechaHora: p.fechaHora
  }))
}
