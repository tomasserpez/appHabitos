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
  it('caminata', () => {
    expect(formatearRegistro('caminatas', { ...base, minutos: 30, tipo: 'calle' }).texto).toBe('30 min en la calle')
    expect(formatearRegistro('caminatas', { ...base, minutos: 20, tipo: 'caminadora' }).texto).toBe('20 min en caminadora')
  })
  it('piano', () => {
    expect(formatearRegistro('piano', { ...base, minutos: 10, bloque: 'hanon' }).texto).toBe('Hanon: 10 min')
    expect(formatearRegistro('piano', { ...base, minutos: 20, bloque: 'pieza', pieza: 'Clair de Lune' }).texto)
      .toBe('Clair de Lune: 20 min')
    expect(formatearRegistro('piano', { ...base, minutos: 5, bloque: 'pieza' }).texto).toBe('Pieza: 5 min')
  })
})
