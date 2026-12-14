import { aDate, hoyISO, sumarDias } from '../utils/fecha.js'
import { META } from '../utils/metas.js'
import {
  COSTO, DESCANSO_EVENTO_DIAS, HABITOS, MAX_CARGAS, TOKENS, XP, XP_POR_NIVEL,
  posicion, xpRacha
} from './reglas.js'

const VACIO = { comidas: 0, aguaMl: 0, caminataMin: 0, pianoMin: 0, extras: 0, cargas: { comidas: 0, agua: 0, caminata: 0, piano: 0 } }

/** Metas cumplidas de un día, por hábito. */
function metasDe(r) {
  return {
    comidas: r.comidas >= META.comidas,
    agua: r.aguaMl >= META.aguaMl,
    caminata: r.caminataMin >= META.caminataMin,
    piano: r.pianoMin >= META.pianoMin
  }
}

/**
 * Recorre día por día toda la historia y calcula el estado del juego.
 * Es una función pura: el XP, las rachas y los tokens se recalculan siempre
 * desde los registros, así que editar o borrar un registro lo ajusta solo.
 *
 * Reglas (ver docs/PLAN.md):
 * - Cada carga da XP hasta un máximo diario por hábito; cada meta cumplida da
 *   un hito y el XP de racha de ese hábito.
 * - Un extra resta XP, salvo en un día con evento permitido. El XP nunca baja
 *   del inicio del nivel actual.
 * - El bonus de categoría multiplica el XP ganado (no las penalizaciones).
 * - Una racha se rompe al cerrar un día sin cumplir la meta, salvo que haya un
 *   día libre, un evento permitido (solo alimentación) o un escudo automático
 *   (4 tokens), que el usuario puede rechazar.
 * - Tokens: 1 por día perfecto, 3 por semana perfecta (lunes a domingo) y 5 por reset.
 *
 * @param {object} p
 * @param {Object<string, object>} p.resumen Resumen por día (ver resumenPorDia).
 * @param {Array<{tipo:string, fecha:string, categoria?:string}>} [p.canjes]
 *   `evento` y `diaLibre` gastan tokens ese día; `rechazoEscudo` impide el escudo
 *   automático de una categoría ese día.
 * @param {string} [p.hoy] Día actual (AAAA-MM-DD). El día actual aún no está cerrado.
 * @returns {object} Estado del juego.
 */
export function simular({ resumen, canjes = [], hoy = hoyISO() }) {
  const fechasConDatos = [...Object.keys(resumen), ...canjes.map((c) => c.fecha)]
  const rachas = Object.fromEntries(HABITOS.map((h) => [h, 0]))
  const metasHoy = Object.fromEntries(HABITOS.map((h) => [h, false]))
  const escudos = []
  const perdidas = []
  const canjesInvalidos = []
  let xp = 0
  let tokens = 0
  let ultimoEvento = null
  let semanaPerfecta = 0
  let diaPerfectoHoy = false

  if (fechasConDatos.length > 0) {
    const inicio = fechasConDatos.reduce((a, b) => (a < b ? a : b))
    const libres = new Set(canjes.filter((c) => c.tipo === 'diaLibre').map((c) => c.fecha))
    const eventos = new Set(canjes.filter((c) => c.tipo === 'evento').map((c) => c.fecha))
    const rechazos = new Set(canjes.filter((c) => c.tipo === 'rechazoEscudo').map((c) => `${c.fecha}|${c.categoria}`))

    for (let d = inicio; d <= hoy; d = sumarDias(d, 1)) {
      const cerrado = d < hoy
      const r = resumen[d] || VACIO
      const metas = metasDe(r)
      const perfecto = HABITOS.every((h) => metas[h])

      // Día libre: se gasta con los tokens del inicio del día.
      let libre = false
      if (libres.has(d)) {
        if (tokens >= COSTO.diaLibre) { libre = true; tokens -= COSTO.diaLibre } else canjesInvalidos.push({ tipo: 'diaLibre', fecha: d })
      }
      // Evento permitido: puede pagarse con el token que se gana ese mismo día.
      let evento = false
      if (eventos.has(d)) {
        const disponibles = tokens + (perfecto && !libre ? TOKENS.diaPerfecto : 0)
        const enDescanso = ultimoEvento !== null && d < sumarDias(ultimoEvento, DESCANSO_EVENTO_DIAS)
        if (disponibles >= COSTO.evento && !enDescanso) evento = true
        else canjesInvalidos.push({ tipo: 'evento', fecha: d })
      }

      const pos = posicion(xp)
      let ganado = 0
      for (const h of HABITOS) {
        ganado += Math.min(r.cargas[h], MAX_CARGAS[h]) * XP.carga
        if (libre) continue
        if (metas[h]) {
          rachas[h] += 1
          ganado += XP.hito + xpRacha(rachas[h])
        } else if (cerrado && rachas[h] > 0) {
          if (h === 'comidas' && evento) continue
          if (tokens >= COSTO.escudo && !rechazos.has(`${d}|${h}`)) {
            tokens -= COSTO.escudo
            escudos.push({ fecha: d, categoria: h, valor: rachas[h] })
          } else {
            perdidas.push({ fecha: d, categoria: h, valor: rachas[h] })
            rachas[h] = 0
          }
        }
      }
      if (d === hoy && !libre) for (const h of HABITOS) metasHoy[h] = metas[h]

      const antes = xp
      xp += Math.round(ganado * (1 + pos.bonus))
      if (!evento && r.extras > 0) {
        const piso = Math.floor(xp / XP_POR_NIVEL) * XP_POR_NIVEL
        xp = Math.max(xp - r.extras * XP.extra, Math.max(piso, antes - (antes % XP_POR_NIVEL)))
      }

      if (perfecto && !libre) {
        tokens += TOKENS.diaPerfecto
        if (d === hoy) diaPerfectoHoy = true
      }
      if (evento) { tokens -= COSTO.evento; ultimoEvento = d }
      tokens += (posicion(xp).resets - pos.resets) * TOKENS.reset

      // Semana calendario: lunes a domingo.
      const diaSemana = (aDate(d).getDay() + 6) % 7
      if (diaSemana === 0) semanaPerfecta = 0
      if (perfecto && !libre) semanaPerfecta += 1
      if (diaSemana === 6 && cerrado && semanaPerfecta === 7) tokens += TOKENS.semanaPerfecta
    }
  }

  const pos = posicion(xp)
  return {
    xp, ...pos, tokens, rachas, metasHoy, diaPerfectoHoy, escudos, perdidas, canjesInvalidos,
    ultimoEvento,
    proximoEvento: ultimoEvento ? sumarDias(ultimoEvento, DESCANSO_EVENTO_DIAS) : null
  }
}
