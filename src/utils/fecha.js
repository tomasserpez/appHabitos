/**
 * Devuelve la fecha local en formato AAAA-MM-DD.
 * Se usa la fecha local (no UTC) para que un registro hecho de noche
 * quede en el día correcto.
 * @param {Date} [fecha] Fecha a formatear. Por defecto, ahora.
 * @returns {string}
 */
export function hoyISO(fecha = new Date()) {
  const y = fecha.getFullYear()
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
