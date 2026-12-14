import { diasEntre } from '../utils/fecha.js'

export const DIAS_RECORDATORIO = 7

/**
 * Decide si hay que recordar el backup.
 * Se cuenta desde el último backup o, si nunca se hizo uno, desde el primer
 * registro. Sin datos no hay nada que recordar.
 * @param {object} p
 * @param {string|null} p.ultimoBackup Día del último backup (AAAA-MM-DD).
 * @param {string|null} p.primerRegistro Día del primer registro.
 * @param {string} p.hoy
 * @param {number} [p.dias] Cada cuántos días recordar.
 * @param {string|null} [p.descartadoHasta] Día en que se descartó el aviso.
 * @returns {{recordar:boolean, dias:number|null}} `dias` es cuánto hace desde la referencia.
 */
export function evaluarRecordatorio({ ultimoBackup, primerRegistro, hoy, dias = DIAS_RECORDATORIO, descartadoHasta = null }) {
  const referencia = ultimoBackup ?? primerRegistro
  if (!referencia) return { recordar: false, dias: null }
  const pasados = diasEntre(referencia, hoy)
  return { recordar: pasados >= dias && descartadoHasta !== hoy, dias: pasados }
}
