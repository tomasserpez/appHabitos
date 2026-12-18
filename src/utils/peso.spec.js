import { describe, it, expect } from 'vitest'
import { armarHistorialPeso, formatearDiferencia, formatearKg, leerPeso, puntosGrafico } from './peso.js'

describe('leerPeso', () => {
  it('acepta coma o punto y redondea a un decimal', () => {
    expect(leerPeso('78,4')).toBe(78.4)
    expect(leerPeso(' 78.46 ')).toBe(78.5)
    expect(leerPeso(80)).toBe(80)
  })
  it('rechaza vacíos, textos y valores fuera de rango', () => {
    for (const x of ['', 'abc', '19,9', '401', null]) expect(leerPeso(x)).toBeNull()
  })
})

describe('formato', () => {
  it('kilos con coma', () => {
    expect(formatearKg(78.4)).toBe('78,4 kg')
    expect(formatearKg(80)).toBe('80,0 kg')
  })
  it('diferencias', () => {
    expect(formatearDiferencia(null)).toBe('')
    expect(formatearDiferencia(0.3)).toBe('+0,3 kg')
    expect(formatearDiferencia(-1.2)).toBe('−1,2 kg')
    expect(formatearDiferencia(0)).toBe('igual')
  })
})

describe('armarHistorialPeso', () => {
  it('ordena del más nuevo al más viejo y calcula la diferencia con el anterior', () => {
    const h = armarHistorialPeso([
      { id: 2, fechaHora: '2026-01-08T08:00', kg: 79.2 },
      { id: 1, fechaHora: '2026-01-01T08:00', kg: 80 },
      { id: 3, fechaHora: '2026-01-15T08:00', kg: 79.5 }
    ])
    expect(h.map((p) => p.id)).toEqual([3, 2, 1])
    expect(h.map((p) => p.diferencia)).toEqual([0.3, -0.8, null])
  })
  it('sin pesajes devuelve una lista vacía', () => {
    expect(armarHistorialPeso([])).toEqual([])
  })
})

describe('puntosGrafico', () => {
  it('sin datos no hay puntos; con uno solo queda centrado', () => {
    expect(puntosGrafico([], 300, 100)).toEqual([])
    expect(puntosGrafico([{ fechaHora: '2026-01-01T08:00', kg: 80 }], 300, 100)).toMatchObject([{ x: 150, y: 50 }])
  })
  it('lo más pesado queda arriba y el orden es cronológico', () => {
    const p = puntosGrafico([
      { fechaHora: '2026-01-08T08:00', kg: 78 },
      { fechaHora: '2026-01-01T08:00', kg: 80 }
    ], 300, 100)
    expect(p.map((x) => x.kg)).toEqual([80, 78])
    expect(p[0].y).toBeLessThan(p[1].y)
    expect(p[0].x).toBeLessThan(p[1].x)
  })
  it('si todos pesan igual, la línea va al medio', () => {
    const p = puntosGrafico([{ fechaHora: '2026-01-01T08:00', kg: 80 }, { fechaHora: '2026-01-02T08:00', kg: 80 }], 300, 100)
    expect(p.map((x) => x.y)).toEqual([50, 50])
  })
})
