import { describe, it, expect } from 'vitest'
import { posicion, xpRacha, CATEGORIAS, XP_POR_CICLO } from './reglas.js'

describe('reglas', () => {
  it('posicion: nivel y XP dentro del nivel', () => {
    expect(posicion(0)).toMatchObject({ nivel: 1, xpEnNivel: 0, resets: 0, categoria: 'Hierro', bonus: 0 })
    expect(posicion(2500)).toMatchObject({ nivel: 3, xpEnNivel: 500 })
    expect(posicion(99999)).toMatchObject({ nivel: 100, xpEnNivel: 999 })
  })
  it('posicion: reset al completar 100 niveles', () => {
    expect(posicion(XP_POR_CICLO)).toMatchObject({ nivel: 1, resets: 1, categoria: 'Hierro' })
  })
  it('posicion: categoría cada 5 resets con +5% por categoría', () => {
    expect(posicion(XP_POR_CICLO * 4).categoria).toBe('Hierro')
    expect(posicion(XP_POR_CICLO * 5)).toMatchObject({ categoria: 'Cobre', bonus: 0.05 })
    expect(posicion(XP_POR_CICLO * 10)).toMatchObject({ categoria: 'Bronce', bonus: 0.1 })
  })
  it('posicion: la última categoría es Rubí y no sigue creciendo', () => {
    const p = posicion(XP_POR_CICLO * 500)
    expect(p.categoria).toBe(CATEGORIAS.at(-1))
    expect(p.bonus).toBeCloseTo(0.35)
  })
  it('xpRacha sube 25 por día hasta 300', () => {
    expect([1, 2, 3, 9, 10, 50].map(xpRacha)).toEqual([100, 125, 150, 300, 300, 300])
  })
})
