import { describe, it, expect } from 'vitest'
import { segundosAMinutos, formatoCronometro } from './cronometro.js'

describe('cronometro', () => {
  it('segundosAMinutos redondea y exige mínimo 1 minuto', () => {
    expect(segundosAMinutos(0)).toBe(0)
    expect(segundosAMinutos(10)).toBe(1)
    expect(segundosAMinutos(125)).toBe(2)
  })
  it('formatoCronometro da mm:ss', () => {
    expect(formatoCronometro(65)).toBe('01:05')
    expect(formatoCronometro(-3)).toBe('00:00')
  })
})
