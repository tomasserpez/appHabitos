import { META } from './metas.js'

/**
 * Resume los registros de varios días: por cada día, cuánto se logró en cada
 * hábito y cuántas de las 4 metas se cumplieron.
 * @param {{comidas?:Array, extras?:Array, agua?:Array, caminatas?:Array, piano?:Array}} registros
 * @returns {Object<string, {comidas:number, aguaMl:number, caminataMin:number, pianoMin:number, extras:number, cumplidas:number}>}
 *   Mapa AAAA-MM-DD → resumen del día.
 */
export function resumenPorDia({ comidas = [], extras = [], agua = [], caminatas = [], piano = [] }) {
  const dias = {}
  const dia = (f) => (dias[f] ??= { tipos: new Set(), aguaMl: 0, caminataMin: 0, pianoMin: 0, extras: 0 })
  for (const r of comidas) dia(r.fecha).tipos.add(r.tipo)
  for (const r of extras) dia(r.fecha).extras += 1
  for (const r of agua) dia(r.fecha).aguaMl += Number(r.ml) || 0
  for (const r of caminatas) dia(r.fecha).caminataMin += Number(r.minutos) || 0
  for (const r of piano) dia(r.fecha).pianoMin += Number(r.minutos) || 0

  return Object.fromEntries(
    Object.entries(dias).map(([fecha, d]) => {
      const cumplidas = [
        d.tipos.size >= META.comidas,
        d.aguaMl >= META.aguaMl,
        d.caminataMin >= META.caminataMin,
        d.pianoMin >= META.pianoMin
      ].filter(Boolean).length
      return [fecha, {
        comidas: d.tipos.size, aguaMl: d.aguaMl, caminataMin: d.caminataMin,
        pianoMin: d.pianoMin, extras: d.extras, cumplidas
      }]
    })
  )
}
