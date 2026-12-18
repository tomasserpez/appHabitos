import { describe, it, expect } from 'vitest'
import { formatearRegistro } from './registros.js'

const base = { id: 1, fechaHora: '2026-01-05T09:07' }

describe('formatearRegistro', () => {
  it('comida', () => {
    expect(formatearRegistro('comidas', { ...base, tipo: 'desayuno', descripcion: 'tostadas' }))
      .toEqual({ id: 1, hora: '09:07', texto: 'Desayuno: tostadas' })
  })
  it('extra con y sin comida', () => {
    expect(formatearRegistro('extras', { ...base, descripcion: 'alfajor', comida: 'merienda' }).texto)
      .toBe('Extra: alfajor (Merienda)')
    expect(formatearRegistro('extras', { ...base, descripcion: 'alfajor', comida: null }).texto)
      .toBe('Extra: alfajor')
  })
  it('agua', () => {
    expect(formatearRegistro('agua', { ...base, ml: 500 }).texto).toBe('500 ml')
  })
  it('minutos con y sin opción', () => {
    expect(formatearRegistro('minutos', { ...base, minutos: 30, opcion: 'Calle' }).texto).toBe('Calle: 30 min')
    expect(formatearRegistro('minutos', { ...base, minutos: 20 }).texto).toBe('20 min')
  })
})
