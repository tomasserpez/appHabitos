import { describe, it, expect } from 'vitest'
import { celdasMes, sumarMeses, nombreMes, rangoMes } from './calendario.js'

describe('calendario', () => {
  it('celdasMes empieza en lunes y rellena con null', () => {
    // 1 de diciembre de 2026 es martes: 1 hueco
    const c = celdasMes(2026, 12)
    expect(c[0]).toBeNull()
    expect(c[1]).toBe('2026-12-01')
    expect(c).toHaveLength(1 + 31)
    // 1 de junio de 2026 es lunes: sin huecos
    expect(celdasMes(2026, 6)[0]).toBe('2026-06-01')
    // 1 de febrero de 2026 es domingo: 6 huecos, 28 días
    const feb = celdasMes(2026, 2)
    expect(feb.filter((x) => x === null)).toHaveLength(6)
    expect(feb).toHaveLength(6 + 28)
  })
  it('sumarMeses cruza años', () => {
    expect(sumarMeses({ anio: 2026, mes: 12 }, 1)).toEqual({ anio: 2027, mes: 1 })
    expect(sumarMeses({ anio: 2026, mes: 1 }, -1)).toEqual({ anio: 2025, mes: 12 })
    expect(sumarMeses({ anio: 2026, mes: 5 }, 0)).toEqual({ anio: 2026, mes: 5 })
  })
  it('nombreMes devuelve el mes y el año', () => {
    expect(nombreMes(2026, 12)).toMatch(/diciembre.*2026/i)
  })
  it('rangoMes da primer y último día', () => {
    expect(rangoMes(2026, 2)).toEqual({ desde: '2026-02-01', hasta: '2026-02-28' })
    expect(rangoMes(2028, 2).hasta).toBe('2028-02-29')
  })
})
