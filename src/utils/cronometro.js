/**
 * Convierte segundos en minutos enteros. Cualquier tiempo mayor a 0
 * cuenta como mínimo 1 minuto.
 * @param {number} segundos
 * @returns {number}
 */
export function segundosAMinutos(segundos) {
  if (segundos <= 0) return 0
  return Math.max(1, Math.round(segundos / 60))
}

/**
 * Formatea segundos como mm:ss.
 * @param {number} segundos
 * @returns {string}
 */
export function formatoCronometro(segundos) {
  const s = Math.max(0, Math.floor(segundos))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
