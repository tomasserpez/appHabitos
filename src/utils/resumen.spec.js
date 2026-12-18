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
      minutos: [{ fecha: f, habitoId: 'caminata', minutos: 10 }, { fecha: f, habitoId: 'piano', minutos: 30 }],
      extras: [{ fecha: f }]
    })
    expect(r[f]).toEqual({
      comidas: 4, aguaMl: 2000, extras: 1, minutos: { caminata: 10, piano: 30 },
      cargas: { comidas: 5, agua: 2, caminata: 1, piano: 1 }, cumplidas: 3, total: 4
    })
  })
  it('separa días distintos', () => {
    const r = resumenPorDia({ agua: [{ fecha: '2026-01-05', ml: 100 }, { fecha: '2026-01-06', ml: 200 }] })
    expect(Object.keys(r)).toEqual(['2026-01-05', '2026-01-06'])
    expect(r['2026-01-06'].cumplidas).toBe(0)
  })
  it('solo cuentan los hábitos activos ese día y con la meta de ese día', () => {
    const habitos = [
      { id: 'caminata', nombre: 'Caminata', metas: [{ desde: '0000-01-01', minutos: 30 }, { desde: '2026-01-06', minutos: 45 }], opciones: [], maxCargas: 1, desde: '0000-01-01', hasta: null },
      { id: 'dibujo', nombre: 'Dibujo', metas: [{ desde: '2026-01-06', minutos: 10 }], opciones: [], maxCargas: 1, desde: '2026-01-06', hasta: null }
    ]
    const r = resumenPorDia({
      minutos: [
        { fecha: '2026-01-05', habitoId: 'caminata', minutos: 30 },
        { fecha: '2026-01-06', habitoId: 'caminata', minutos: 30 },
        { fecha: '2026-01-06', habitoId: 'dibujo', minutos: 10 }
      ]
    }, habitos)
    expect(r['2026-01-05']).toMatchObject({ cumplidas: 1, total: 3 })
    expect(r['2026-01-06']).toMatchObject({ cumplidas: 1, total: 4 })
  })
})
