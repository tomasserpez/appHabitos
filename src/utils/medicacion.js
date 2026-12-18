import { aDate } from './fecha.js'

/** Días de la semana en el orden de la app: 0 = lunes ... 6 = domingo. */
export const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Todos los días de la semana. */
export const TODOS_LOS_DIAS = [0, 1, 2, 3, 4, 5, 6]

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * Día de la semana de una fecha, con lunes = 0.
 * @param {string} fecha AAAA-MM-DD
 * @returns {number}
 */
export function diaSemana(fecha) {
  return (aDate(fecha).getDay() + 6) % 7
}

/**
 * Horarios a partir de un texto separado por comas, espacios o saltos de línea
 * ("8:00, 20:30"). Devuelve los horarios en formato HH:mm, ordenados y sin repetir.
 * Un horario inválido se devuelve como null en esa posición del resultado de `validar`.
 * @param {string} texto
 * @returns {string[]}
 */
export function horariosDeTexto(texto) {
  const hs = String(texto ?? '').split(/[,\s]+/).filter(Boolean)
    .map((h) => (/^\d:/.test(h) ? `0${h}` : h))
  return [...new Set(hs)].sort()
}

/**
 * Valida los datos de un medicamento.
 * @param {{nombre:string, horarios:string[], dias:number[]}} datos
 * @returns {string|null} Mensaje de error, o null si está bien.
 */
export function validarMedicamento({ nombre, horarios, dias }) {
  if (!String(nombre ?? '').trim()) return 'Poné el nombre del medicamento.'
  if (!horarios.length) return 'Poné al menos un horario, por ejemplo 08:00.'
  if (horarios.some((h) => !HORA.test(h))) return 'Los horarios van como HH:mm, por ejemplo 08:00 o 20:30.'
  if (!dias.length) return 'Elegí al menos un día de la semana.'
  return null
}

/**
 * Pauta (horarios y días) de un medicamento en una fecha: la del último tramo que ya había empezado.
 * @param {{pautas:Array<{desde:string, horarios:string[], dias:number[]}>}} med
 * @param {string} fecha
 */
export function pautaEn(med, fecha) {
  let vigente = med.pautas[0]
  for (const p of med.pautas) if (p.desde <= fecha) vigente = p
  return vigente
}

/** Indica si el medicamento cuenta en esa fecha (ya empezó y no se quitó). */
export function medicamentoActivoEn(med, fecha) {
  return med.desde <= fecha && (!med.hasta || fecha <= med.hasta)
}

/**
 * Tomas que hay que hacer en un día, ordenadas por horario.
 * @param {Array} medicamentos
 * @param {string} fecha AAAA-MM-DD
 * @returns {Array<{medicamentoId:number, nombre:string, dosis:string, nota:string, horario:string}>}
 */
export function tomasPrevistas(medicamentos, fecha) {
  const dia = diaSemana(fecha)
  const lista = []
  for (const m of medicamentos) {
    if (!medicamentoActivoEn(m, fecha)) continue
    const pauta = pautaEn(m, fecha)
    if (!pauta.dias.includes(dia)) continue
    for (const horario of pauta.horarios) {
      lista.push({ medicamentoId: m.id, nombre: m.nombre, dosis: m.dosis ?? '', nota: m.nota ?? '', horario })
    }
  }
  return lista.sort((a, b) => a.horario.localeCompare(b.horario) || a.nombre.localeCompare(b.nombre))
}

/**
 * Cruza lo previsto con lo registrado: a cada toma prevista le asigna su registro
 * (mismo medicamento y horario). Los registros que no corresponden a ninguna
 * toma prevista (por ejemplo de un horario que ya cambió) quedan en `otras`.
 * @param {Array} previstas Resultado de `tomasPrevistas`.
 * @param {Array<{id:number, medicamentoId:number, horario:string, fechaHora:string}>} registradas
 * @param {Array} [medicamentos] Para mostrar el nombre de las `otras`.
 * @returns {{agenda:Array, otras:Array, tomadas:number, total:number}}
 */
export function armarAgenda(previstas, registradas, medicamentos = []) {
  const usadas = new Set()
  const agenda = previstas.map((p) => {
    const toma = registradas.find((t) => !usadas.has(t.id) && t.medicamentoId === p.medicamentoId && t.horario === p.horario) ?? null
    if (toma) usadas.add(toma.id)
    return { ...p, toma }
  })
  const nombres = Object.fromEntries(medicamentos.map((m) => [m.id, m.nombre]))
  const otras = registradas.filter((t) => !usadas.has(t.id))
    .map((t) => ({ ...t, nombre: nombres[t.medicamentoId] ?? 'Medicamento' }))
  return { agenda, otras, tomadas: agenda.filter((a) => a.toma).length, total: agenda.length }
}

/**
 * Agrega un medicamento que cuenta desde `hoy`.
 * @param {Array} medicamentos
 * @param {{nombre:string, dosis?:string, nota?:string, horarios:string[], dias:number[]}} datos
 * @param {string} hoy AAAA-MM-DD
 * @returns {object} El medicamento nuevo (sin id: lo asigna la base).
 */
export function nuevoMedicamento(datos, hoy) {
  return {
    nombre: datos.nombre.trim(),
    dosis: (datos.dosis ?? '').trim(),
    nota: (datos.nota ?? '').trim(),
    pautas: [{ desde: hoy, horarios: datos.horarios, dias: [...datos.dias].sort() }],
    desde: hoy,
    hasta: null
  }
}

/**
 * Cambia un medicamento. Un cambio de horarios o días rige desde `hoy`: los días
 * anteriores conservan la pauta que tenían.
 * @param {object} med
 * @param {{nombre:string, dosis?:string, nota?:string, horarios:string[], dias:number[]}} datos
 * @param {string} hoy
 * @returns {object} Medicamento actualizado.
 */
export function cambiarMedicamento(med, datos, hoy) {
  const actual = pautaEn(med, hoy)
  const dias = [...datos.dias].sort()
  const igual = actual.horarios.join() === datos.horarios.join() && actual.dias.join() === dias.join()
  const pautas = igual
    ? med.pautas
    : [...med.pautas.filter((p) => p.desde < hoy), { desde: hoy, horarios: datos.horarios, dias }]
  return {
    ...med,
    nombre: datos.nombre.trim(),
    dosis: (datos.dosis ?? '').trim(),
    nota: (datos.nota ?? '').trim(),
    pautas
  }
}
