import { describe, it, expect } from 'vitest'
import { hoyISO } from './fecha.js'

describe('hoyISO', () => {
  it('formatea una fecha local como AAAA-MM-DD', () => {
    expect(hoyISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('usa la fecha actual por defecto', () => {
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
