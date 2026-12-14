/**
 * Utilidades de fecha. Todas trabajan en hora local del dispositivo y
 * guardan fechas como texto ("AAAA-MM-DD" y "AAAA-MM-DDTHH:mm") para evitar
 * problemas de zona horaria.
 */

const pad = (n) => String(n).padStart(2, '0')

/**
 * Devuelve la fecha local en formato AAAA-MM-DD.
 * @param {Date} [fecha] Fecha a formatear. Por defecto, ahora.
 * @returns {string}
 */
export function hoyISO(fecha = new Date()) {
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`
}

/**
 * Devuelve fecha y hora local como AAAA-MM-DDTHH:mm (formato de input datetime-local).
 * @param {Date} [fecha]
 * @returns {string}
 */
export function aInputLocal(fecha = new Date()) {
  return `${hoyISO(fecha)}T${pad(fecha.getHours())}:${pad(fecha.getMinutes())}`
}

/**
 * Extrae el día (AAAA-MM-DD) de una fecha y hora local.
 * @param {string} fechaHora
 * @returns {string}
 */
export function fechaDe(fechaHora) {
  return fechaHora.slice(0, 10)
}

/**
 * Extrae la hora (HH:mm) de una fecha y hora local.
 * @param {string} fechaHora
 * @returns {string}
 */
export function horaDe(fechaHora) {
  return fechaHora.slice(11, 16)
}

/**
 * Convierte AAAA-MM-DD en un Date local a medianoche.
 * @param {string} fecha
 * @returns {Date}
 */
export function aDate(fecha) {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Suma (o resta) días a una fecha AAAA-MM-DD.
 * @param {string} fecha
 * @param {number} dias
 * @returns {string}
 */
export function sumarDias(fecha, dias) {
  const d = aDate(fecha)
  d.setDate(d.getDate() + dias)
  return hoyISO(d)
}

/**
 * Combina un día con la hora actual. Sirve para cargar días anteriores
 * con una hora por defecto razonable.
 * @param {string} fecha AAAA-MM-DD
 * @param {Date} [ahora]
 * @returns {string} AAAA-MM-DDTHH:mm
 */
export function combinarConHoraActual(fecha, ahora = new Date()) {
  return `${fecha}T${pad(ahora.getHours())}:${pad(ahora.getMinutes())}`
}

/**
 * Etiqueta legible de un día: "Hoy", "Ayer" o "lun 14 dic".
 * @param {string} fecha AAAA-MM-DD
 * @param {Date} [ahora]
 * @returns {string}
 */
export function etiquetaDia(fecha, ahora = new Date()) {
  const hoy = hoyISO(ahora)
  if (fecha === hoy) return 'Hoy'
  if (fecha === sumarDias(hoy, -1)) return 'Ayer'
  return aDate(fecha)
    .toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
    .replace(/\./g, '')
}

/**
 * Cantidad de días entre dos fechas AAAA-MM-DD (hasta - desde).
 * @param {string} desde
 * @param {string} hasta
 * @returns {number}
 */
export function diasEntre(desde, hasta) {
  return Math.round((aDate(hasta) - aDate(desde)) / 86400000)
}

/**
 * Etiqueta larga de un día, por ejemplo "lunes, 14 de diciembre de 2026".
 * @param {string} fecha AAAA-MM-DD
 * @returns {string}
 */
export function etiquetaLarga(fecha) {
  return aDate(fecha).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
