import { HABITOS_POR_DEFECTO, activosEn, metaEn } from './habitos.js'
import { META } from './metas.js'

/**
 * Resume los registros de varios días: por cada día, cuánto se logró en cada
 * hábito y cuántas metas se cumplieron de las que contaban ese día.
 * @param {{comidas?:Array, extras?:Array, agua?:Array, minutos?:Array}} registros
 *   `minutos` son los registros de los hábitos de minutos (campo `habitoId`).
 * @param {Array} [habitos] Hábitos de minutos (por defecto, caminata y piano).
 * @returns {Object<string, {comidas:number, aguaMl:number, extras:number, minutos:Object<string, number>, cargas:Object<string, number>, cumplidas:number, total:number}>}
 *   Mapa AAAA-MM-DD → resumen del día.
 */
export function resumenPorDia({ comidas = [], extras = [], agua = [], minutos = [] }, habitos = HABITOS_POR_DEFECTO) {
  const dias = {}
  const dia = (f) => (dias[f] ??= {
    tipos: new Set(), aguaMl: 0, extras: 0, minutos: {}, cargas: { comidas: 0, agua: 0 }
  })
  for (const r of comidas) { const d = dia(r.fecha); d.tipos.add(r.tipo); d.cargas.comidas += 1 }
  for (const r of extras) dia(r.fecha).extras += 1
  for (const r of agua) { const d = dia(r.fecha); d.aguaMl += Number(r.ml) || 0; d.cargas.agua += 1 }
  for (const r of minutos) {
    const d = dia(r.fecha)
    d.minutos[r.habitoId] = (d.minutos[r.habitoId] || 0) + (Number(r.minutos) || 0)
    d.cargas[r.habitoId] = (d.cargas[r.habitoId] || 0) + 1
  }

  return Object.fromEntries(
    Object.entries(dias).map(([fecha, d]) => {
      const activos = activosEn(habitos, fecha)
      const cumplidas = [
        d.tipos.size >= META.comidas,
        d.aguaMl >= META.aguaMl,
        ...activos.map((h) => (d.minutos[h.id] || 0) >= metaEn(h, fecha))
      ].filter(Boolean).length
      return [fecha, {
        comidas: d.tipos.size, aguaMl: d.aguaMl, extras: d.extras,
        minutos: d.minutos, cargas: d.cargas, cumplidas, total: 2 + activos.length
      }]
    })
  )
}
