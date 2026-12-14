import { describe, it, expect } from 'vitest'
import { progreso, comidasDistintas, sumar, META } from './metas.js'

describe('metas', () => {
  it('progreso calcula porcentaje y cumplimiento', () => {
    expect(progreso(1000, META.aguaMl)).toEqual({ valor: 1000, meta: 2000, porcentaje: 50, cumplida: false })
  })
  it('progreso limita el porcentaje a 100 y marca cumplida', () => {
    const p = progreso(3000, 2000)
    expect(p.porcentaje).toBe(100)
    expect(p.cumplida).toBe(true)
  })
  it('comidasDistintas ignora repetidas', () => {
    expect(comidasDistintas([{ tipo: 'desayuno' }, { tipo: 'desayuno' }, { tipo: 'cena' }])).toBe(2)
  })
  it('sumar suma un campo e ignora valores inválidos', () => {
    expect(sumar([{ ml: 500 }, { ml: 250 }, {}], 'ml')).toBe(750)
  })
})
