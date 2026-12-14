import { describe, it, expect } from 'vitest'
import { resumenPorDia } from './resumen.js'

describe('resumenPorDia', () => {
  it('devuelve vacío sin registros', () => {
    expect(resumenPorDia({})).toEqual({})
  })
  it('suma por día y cuenta metas cumplidas', () => {
    const f = '2026-01-05'
    const r = resumenPorDia({
      comidas: ['desayuno', 'almuerzo', 'merienda', 'cena', 'cena'].map((tipo) => ({ fecha: f, tipo })),
      agua: [{ fecha: f, ml: 1500 }, { fecha: f, ml: 500 }],
      caminatas: [{ fecha: f, minutos: 10 }],
      piano: [{ fecha: f, minutos: 30 }],
      extras: [{ fecha: f }]
    })
    expect(r[f]).toEqual({
      comidas: 4, aguaMl: 2000, caminataMin: 10, pianoMin: 30, extras: 1,
      cargas: { comidas: 5, agua: 2, caminata: 1, piano: 1 }, cumplidas: 3
    })
  })
  it('separa días distintos', () => {
    const r = resumenPorDia({ agua: [{ fecha: '2026-01-05', ml: 100 }, { fecha: '2026-01-06', ml: 200 }] })
    expect(Object.keys(r)).toEqual(['2026-01-05', '2026-01-06'])
    expect(r['2026-01-06'].cumplidas).toBe(0)
  })
})
