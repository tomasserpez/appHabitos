import { describe, it, expect } from 'vitest'
import {
  armarAgenda, cambiarMedicamento, diaSemana, horariosDeTexto, medicamentoActivoEn, nuevoMedicamento,
  pautaEn, tomasPrevistas, validarMedicamento
} from './medicacion.js'

const lunes = '2026-01-05'
const martes = '2026-01-06'
const base = { horarios: ['08:00', '20:00'], dias: [0, 2, 4] }

describe('medicacion', () => {
  it('diaSemana: lunes es 0 y domingo es 6', () => {
    expect(diaSemana(lunes)).toBe(0)
    expect(diaSemana('2026-01-11')).toBe(6)
  })
  it('horariosDeTexto normaliza, ordena y no repite', () => {
    expect(horariosDeTexto('20:00, 8:30\n08:30  12:00')).toEqual(['08:30', '12:00', '20:00'])
    expect(horariosDeTexto(null)).toEqual([])
  })
  it('validarMedicamento', () => {
    expect(validarMedicamento({ nombre: '', ...base })).toMatch('nombre')
    expect(validarMedicamento({ nombre: 'a', horarios: [], dias: [0] })).toMatch('horario')
    expect(validarMedicamento({ nombre: 'a', horarios: ['25:00'], dias: [0] })).toMatch('HH:mm')
    expect(validarMedicamento({ nombre: 'a', horarios: ['8:00'], dias: [0] })).toMatch('HH:mm')
    expect(validarMedicamento({ nombre: 'a', horarios: ['08:00'], dias: [] })).toMatch('día')
    expect(validarMedicamento({ nombre: 'a', ...base })).toBeNull()
  })
  it('nuevoMedicamento arranca hoy con su pauta', () => {
    const m = nuevoMedicamento({ nombre: ' Ibu ', dosis: ' 1 comp ', nota: '', horarios: ['08:00'], dias: [4, 0] }, lunes)
    expect(m).toEqual({
      nombre: 'Ibu', dosis: '1 comp', nota: '',
      pautas: [{ desde: lunes, horarios: ['08:00'], dias: [0, 4] }], desde: lunes, hasta: null
    })
    expect(nuevoMedicamento({ nombre: 'x', horarios: ['09:00'], dias: [1] }, lunes)).toMatchObject({ dosis: '', nota: '' })
  })
  it('activo entre desde y hasta', () => {
    const m = { desde: lunes, hasta: martes }
    expect(medicamentoActivoEn(m, '2026-01-04')).toBe(false)
    expect(medicamentoActivoEn(m, martes)).toBe(true)
    expect(medicamentoActivoEn(m, '2026-01-07')).toBe(false)
    expect(medicamentoActivoEn({ desde: lunes, hasta: null }, '2030-01-01')).toBe(true)
  })
  it('tomasPrevistas respeta días, horarios y orden', () => {
    const meds = [
      { id: 1, nombre: 'B', dosis: '10 mg', nota: 'con comida', pautas: [{ desde: lunes, ...base }], desde: lunes, hasta: null },
      { id: 2, nombre: 'A', pautas: [{ desde: lunes, horarios: ['08:00'], dias: [0, 1, 2, 3, 4, 5, 6] }], desde: lunes, hasta: null }
    ]
    expect(tomasPrevistas(meds, lunes).map((t) => [t.horario, t.nombre])).toEqual([['08:00', 'A'], ['08:00', 'B'], ['20:00', 'B']])
    expect(tomasPrevistas(meds, martes).map((t) => t.nombre)).toEqual(['A'])
    expect(tomasPrevistas(meds, '2026-01-04')).toEqual([])
    expect(tomasPrevistas(meds, lunes)[1]).toMatchObject({ dosis: '10 mg', nota: 'con comida' })
    expect(tomasPrevistas(meds, lunes)[0]).toMatchObject({ dosis: '', nota: '' })
  })
  it('armarAgenda asigna cada registro a su toma y deja el resto en otras', () => {
    const meds = [{ id: 1, nombre: 'Ibu' }]
    const previstas = [
      { medicamentoId: 1, nombre: 'Ibu', horario: '08:00' },
      { medicamentoId: 1, nombre: 'Ibu', horario: '20:00' }
    ]
    const regs = [
      { id: 10, medicamentoId: 1, horario: '08:00', fechaHora: `${lunes}T08:12` },
      { id: 11, medicamentoId: 1, horario: '14:00', fechaHora: `${lunes}T14:00` },
      { id: 12, medicamentoId: 9, horario: '08:00', fechaHora: `${lunes}T09:00` }
    ]
    const r = armarAgenda(previstas, regs, meds)
    expect(r).toMatchObject({ tomadas: 1, total: 2 })
    expect(r.agenda[0].toma.id).toBe(10)
    expect(r.agenda[1].toma).toBeNull()
    expect(r.otras.map((o) => [o.id, o.nombre])).toEqual([[11, 'Ibu'], [12, 'Medicamento']])
    expect(armarAgenda([], [])).toEqual({ agenda: [], otras: [], tomadas: 0, total: 0 })
  })
  it('cambiarMedicamento: nombre al instante, pauta nueva desde hoy', () => {
    const m = nuevoMedicamento({ nombre: 'Ibu', horarios: ['08:00'], dias: [0, 1, 2, 3, 4, 5, 6] }, lunes)
    const hoy = '2026-01-10'
    const igual = cambiarMedicamento(m, { nombre: 'Ibuprofeno', dosis: '1', horarios: ['08:00'], dias: [6, 5, 4, 3, 2, 1, 0] }, hoy)
    expect(igual.nombre).toBe('Ibuprofeno')
    expect(igual.pautas).toHaveLength(1)
    const otra = cambiarMedicamento(m, { nombre: 'Ibu', horarios: ['09:00', '21:00'], dias: [0] }, hoy)
    expect(pautaEn(otra, '2026-01-09').horarios).toEqual(['08:00'])
    expect(pautaEn(otra, hoy).horarios).toEqual(['09:00', '21:00'])
    // Un segundo cambio el mismo día reemplaza el tramo de hoy.
    const tercera = cambiarMedicamento(otra, { nombre: 'Ibu', horarios: ['10:00'], dias: [0] }, hoy)
    expect(tercera.pautas).toHaveLength(2)
    expect(pautaEn(tercera, hoy).horarios).toEqual(['10:00'])
  })
})
