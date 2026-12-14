import { describe, it, expect } from 'vitest'
import {
  hoyISO, aInputLocal, fechaDe, horaDe, aDate, sumarDias,
  combinarConHoraActual, etiquetaDia, diasEntre, etiquetaLarga
} from './fecha.js'

describe('fecha', () => {
  it('hoyISO formatea una fecha local', () => {
    expect(hoyISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
  it('aInputLocal incluye la hora', () => {
    expect(aInputLocal(new Date(2026, 0, 5, 9, 7))).toBe('2026-01-05T09:07')
    expect(aInputLocal()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
  it('fechaDe y horaDe separan fecha y hora', () => {
    expect(fechaDe('2026-01-05T09:07')).toBe('2026-01-05')
    expect(horaDe('2026-01-05T09:07')).toBe('09:07')
  })
  it('aDate crea una fecha local a medianoche', () => {
    const d = aDate('2026-03-10')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 2, 10, 0])
  })
  it('sumarDias cruza meses y años', () => {
    expect(sumarDias('2026-01-31', 1)).toBe('2026-02-01')
    expect(sumarDias('2026-01-01', -1)).toBe('2025-12-31')
  })
  it('combinarConHoraActual usa el día dado y la hora actual', () => {
    expect(combinarConHoraActual('2026-01-02', new Date(2026, 5, 9, 18, 30))).toBe('2026-01-02T18:30')
  })
  it('etiquetaDia devuelve Hoy, Ayer o fecha corta', () => {
    const ahora = new Date(2026, 0, 10, 12, 0)
    expect(etiquetaDia('2026-01-10', ahora)).toBe('Hoy')
    expect(etiquetaDia('2026-01-09', ahora)).toBe('Ayer')
    expect(etiquetaDia('2026-01-05', ahora)).toMatch(/5/)
  })
})

describe('fecha: diferencias y etiquetas largas', () => {
  it('diasEntre cuenta días, también entre meses y años', () => {
    expect(diasEntre('2026-01-05', '2026-01-12')).toBe(7)
    expect(diasEntre('2025-12-30', '2026-01-02')).toBe(3)
    expect(diasEntre('2026-01-05', '2026-01-05')).toBe(0)
    expect(diasEntre('2026-01-12', '2026-01-05')).toBe(-7)
  })
  it('etiquetaLarga incluye día de la semana y mes', () => {
    expect(etiquetaLarga('2026-12-14')).toMatch(/lunes.*14.*diciembre.*2026/)
  })
})
