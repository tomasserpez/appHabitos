import { describe, it, expect } from 'vitest'
import {
  FECHA_ORIGEN, HABITOS_POR_DEFECTO, activoEn, activosEn, agregarHabito, cambiarHabito, idDeNombre,
  metaEn, nombresDe, opcionesDeTexto, quitarHabito, validarHabito
} from './habitos.js'

const caminata = HABITOS_POR_DEFECTO[0]

describe('habitos', () => {
  it('por defecto hay caminata y piano desde siempre', () => {
    expect(HABITOS_POR_DEFECTO.map((h) => [h.id, h.desde, h.maxCargas])).toEqual([
      ['caminata', FECHA_ORIGEN, 1], ['piano', FECHA_ORIGEN, 2]
    ])
  })
  it('metaEn usa el último tramo que ya empezó', () => {
    const h = { metas: [{ desde: '0000-01-01', minutos: 30 }, { desde: '2026-03-01', minutos: 45 }] }
    expect(metaEn(h, '2026-02-28')).toBe(30)
    expect(metaEn(h, '2026-03-01')).toBe(45)
    expect(metaEn(h, '2027-01-01')).toBe(45)
    expect(metaEn({ metas: [{ desde: '2026-03-01', minutos: 10 }] }, '2026-01-01')).toBe(10)
  })
  it('activoEn respeta desde y hasta', () => {
    const h = { desde: '2026-03-01', hasta: '2026-03-10' }
    expect(activoEn(h, '2026-02-28')).toBe(false)
    expect(activoEn(h, '2026-03-05')).toBe(true)
    expect(activoEn(h, '2026-03-11')).toBe(false)
    expect(activoEn({ desde: '2026-03-01', hasta: null }, '2030-01-01')).toBe(true)
    expect(activosEn([h, caminata], '2026-03-05')).toHaveLength(2)
  })
  it('nombresDe incluye fijos y quitados', () => {
    const quitado = { ...caminata, id: 'viejo', nombre: 'Viejo', hasta: '2026-01-01' }
    expect(nombresDe([quitado])).toEqual({ comidas: 'Alimentación', agua: 'Agua', viejo: 'Viejo' })
  })
  it('opcionesDeTexto separa por coma o línea, sin repetidos ni vacíos', () => {
    expect(opcionesDeTexto(' Hanon, Pieza\nHanon ,, ')).toEqual(['Hanon', 'Pieza'])
    expect(opcionesDeTexto(null)).toEqual([])
  })
  it('validarHabito', () => {
    expect(validarHabito({ nombre: ' ', minutos: 10, maxCargas: 1 })).toMatch('nombre')
    expect(validarHabito({ nombre: 'a', minutos: 0, maxCargas: 1 })).toMatch('minutos')
    expect(validarHabito({ nombre: 'a', minutos: 10, maxCargas: 5 })).toMatch('1 a 4')
    expect(validarHabito({ nombre: 'a', minutos: 10, maxCargas: 1.5 })).toMatch('1 a 4')
    expect(validarHabito({ nombre: 'a', minutos: 10, maxCargas: 2 })).toBeNull()
  })
  it('idDeNombre quita tildes y evita repetidos, también con los fijos', () => {
    expect(idDeNombre('Meditación Guiada!', [])).toBe('meditacion-guiada')
    expect(idDeNombre('Piano', ['piano'])).toBe('piano-2')
    expect(idDeNombre('Agua', [])).toBe('agua-2')
    expect(idDeNombre('???', [])).toBe('habito')
  })
  it('agregarHabito empieza hoy y no toca el pasado', () => {
    const lista = agregarHabito(HABITOS_POR_DEFECTO, { nombre: ' Dibujo ', minutos: '20', opciones: ['Boceto'], maxCargas: 2 }, '2026-12-17')
    expect(lista).toHaveLength(3)
    expect(lista[2]).toEqual({
      id: 'dibujo', nombre: 'Dibujo', metas: [{ desde: '2026-12-17', minutos: 20 }],
      opciones: ['Boceto'], maxCargas: 2, desde: '2026-12-17', hasta: null
    })
    expect(agregarHabito([], { nombre: 'x', minutos: 5 }, '2026-12-17')[0]).toMatchObject({ opciones: [], maxCargas: 1 })
  })
  it('cambiarHabito: la meta nueva rige desde hoy y la vieja queda para el pasado', () => {
    const lista = cambiarHabito(HABITOS_POR_DEFECTO, 'caminata', { minutos: 45, nombre: ' Paseo ', maxCargas: 2, opciones: ['Calle'] }, '2026-12-17')
    const h = lista[0]
    expect(h).toMatchObject({ nombre: 'Paseo', maxCargas: 2, opciones: ['Calle'] })
    expect(metaEn(h, '2026-12-16')).toBe(30)
    expect(metaEn(h, '2026-12-17')).toBe(45)
    // Cambiarla de nuevo el mismo día reemplaza el tramo de hoy.
    const otra = cambiarHabito(lista, 'caminata', { minutos: 60 }, '2026-12-17')[0]
    expect(otra.metas).toHaveLength(2)
    expect(metaEn(otra, '2026-12-17')).toBe(60)
    // Sin cambio de meta no agrega tramos; no toca otros hábitos.
    expect(cambiarHabito(lista, 'caminata', { minutos: 45 }, '2026-12-17')[0].metas).toHaveLength(2)
    expect(lista[1]).toBe(HABITOS_POR_DEFECTO[1])
  })
  it('quitarHabito conserva el historial; si empezó hoy lo elimina', () => {
    const lista = quitarHabito(HABITOS_POR_DEFECTO, 'piano', '2026-12-16')
    expect(lista[1]).toMatchObject({ id: 'piano', hasta: '2026-12-16' })
    expect(activoEn(lista[1], '2026-12-16')).toBe(true)
    expect(activoEn(lista[1], '2026-12-17')).toBe(false)
    const nueva = agregarHabito([], { nombre: 'x', minutos: 5 }, '2026-12-17')
    expect(quitarHabito(nueva, 'x', '2026-12-16')).toEqual([])
  })
})
