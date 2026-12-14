import { describe, it, expect } from 'vitest'
import { simular } from './simulador.js'
import { resumenPorDia } from '../utils/resumen.js'
import { sumarDias } from '../utils/fecha.js'

/** Día perfecto: las 4 metas con las cargas mínimas (4+1+1+1 = 7 cargas). */
const perfecto = (fecha) => ({
  comidas: ['desayuno', 'almuerzo', 'merienda', 'cena'].map((tipo) => ({ fecha, tipo })),
  agua: [{ fecha, ml: 2000 }],
  caminatas: [{ fecha, minutos: 30 }],
  piano: [{ fecha, minutos: 30 }]
})
const unir = (...lista) => {
  const r = { comidas: [], extras: [], agua: [], caminatas: [], piano: [] }
  for (const l of lista) for (const k of Object.keys(l)) r[k].push(...l[k])
  return resumenPorDia(r)
}
const D = (n) => sumarDias('2026-01-05', n) // 2026-01-05 es lunes

describe('simular', () => {
  it('sin registros devuelve el estado inicial', () => {
    const e = simular({ resumen: {}, hoy: D(0) })
    expect(e).toMatchObject({ xp: 0, nivel: 1, tokens: 0, categoria: 'Hierro' })
    expect(e.rachas).toEqual({ comidas: 0, agua: 0, caminata: 0, piano: 0 })
  })

  it('un día perfecto: cargas + hitos + racha día 1 + 1 token', () => {
    const e = simular({ resumen: unir(perfecto(D(0))), hoy: D(0) })
    // cargas: 4+1+1+1 = 7 * 100; hitos: 4 * 500; racha día 1: 4 * 100
    expect(e.xp).toBe(700 + 2000 + 400)
    expect(e.tokens).toBe(1)
    expect(e.diaPerfectoHoy).toBe(true)
    expect(e.rachas).toEqual({ comidas: 1, agua: 1, caminata: 1, piano: 1 })
    expect(e.metasHoy.agua).toBe(true)
  })

  it('las cargas dan XP solo hasta el máximo diario', () => {
    const f = D(0)
    const agua = Array.from({ length: 10 }, () => ({ fecha: f, ml: 100 }))
    const e = simular({ resumen: unir({ agua }), hoy: f })
    expect(e.xp).toBe(400)
  })

  it('la racha sube 25 por día hasta 300', () => {
    const dias = Array.from({ length: 10 }, (_, i) => perfecto(D(i)))
    const sin = simular({ resumen: unir(...dias.slice(0, 1)), hoy: D(0) }).xp
    const todos = simular({ resumen: unir(...dias), hoy: D(9) })
    expect(todos.rachas.agua).toBe(10)
    // día 10: cargas 700 + hitos 2000 + racha 4 * 300
    const diaDiez = simular({ resumen: unir(...dias), hoy: D(9) }).xp - simular({ resumen: unir(...dias.slice(0, 9)), hoy: D(8) }).xp
    expect(diaDiez).toBe(700 + 2000 + 1200)
    expect(sin).toBe(3100)
  })

  it('un día cerrado sin cumplir rompe la racha y la registra como perdida', () => {
    const e = simular({ resumen: unir(perfecto(D(0))), hoy: D(2) })
    expect(e.rachas.agua).toBe(0)
    expect(e.perdidas).toHaveLength(4)
    expect(e.perdidas[0]).toMatchObject({ fecha: D(1), valor: 1 })
  })

  it('el día actual no rompe racha aunque aún no cumpla', () => {
    const e = simular({ resumen: unir(perfecto(D(0))), hoy: D(1) })
    expect(e.rachas.agua).toBe(1)
    expect(e.perdidas).toHaveLength(0)
  })

  it('un extra resta 200 XP sin bajar del inicio del nivel', () => {
    const f = D(0)
    const base = simular({ resumen: unir({ comidas: [{ fecha: f, tipo: 'cena' }] }), hoy: f }).xp
    const con = simular({ resumen: unir({ comidas: [{ fecha: f, tipo: 'cena' }], extras: [{ fecha: f }] }), hoy: f }).xp
    expect(base).toBe(100)
    expect(con).toBe(0)
    const muchos = simular({ resumen: unir({ extras: Array(10).fill({ fecha: f }) }), hoy: f })
    expect(muchos.xp).toBe(0)
    expect(muchos.nivel).toBe(1)
  })

  it('el extra no baja de nivel', () => {
    const dias = Array.from({ length: 3 }, (_, i) => perfecto(D(i)))
    const e0 = simular({ resumen: unir(...dias), hoy: D(2) })
    expect(e0.nivel).toBeGreaterThan(1)
    const e1 = simular({ resumen: unir(...dias, { extras: Array(20).fill({ fecha: D(2) }) }), hoy: D(2) })
    expect(e1.nivel).toBe(e0.nivel)
    expect(e1.xpEnNivel).toBe(0)
  })

  it('un evento permitido anula la penalización y gasta 3 tokens', () => {
    const resumen = unir(perfecto(D(0)), perfecto(D(1)), perfecto(D(2)), { extras: [{ fecha: D(3) }] })
    const canjes = [{ tipo: 'evento', fecha: D(3) }]
    const con = simular({ resumen, canjes, hoy: D(3) })
    const sin = simular({ resumen, hoy: D(3) })
    expect(con.tokens).toBe(sin.tokens - 3)
    expect(con.xp).toBeGreaterThanOrEqual(sin.xp)
    expect(con.canjesInvalidos).toEqual([])
    expect(con.ultimoEvento).toBe(D(3))
    expect(con.proximoEvento).toBe(D(10))
  })

  it('un evento sin tokens es inválido', () => {
    const e = simular({ resumen: unir(perfecto(D(0))), canjes: [{ tipo: 'evento', fecha: D(0) }], hoy: D(0) })
    expect(e.canjesInvalidos).toEqual([{ tipo: 'evento', fecha: D(0) }])
    expect(e.tokens).toBe(1)
  })

  it('evento: se puede pagar con el token que se gana ese día y mantiene la racha de comidas', () => {
    const resumen = unir(perfecto(D(0)), perfecto(D(1)), perfecto(D(2)))
    expect(simular({ resumen, hoy: D(2) }).tokens).toBe(3)
    const resumen2 = unir(perfecto(D(0)), perfecto(D(1)), perfecto(D(2)), { agua: [{ fecha: D(3), ml: 2000 }] })
    const e = simular({ resumen: resumen2, canjes: [{ tipo: 'evento', fecha: D(3) }], hoy: D(4) })
    expect(e.canjesInvalidos).toEqual([])
    expect(e.rachas.comidas).toBe(3)
    expect(e.perdidas.find((p) => p.categoria === 'comidas')).toBeUndefined()
    expect(e.perdidas.find((p) => p.categoria === 'caminata')).toBeDefined()
  })

  it('el evento respeta el descanso de 7 días', () => {
    const dias = Array.from({ length: 12 }, (_, i) => perfecto(D(i)))
    const canjes = [{ tipo: 'evento', fecha: D(5) }, { tipo: 'evento', fecha: D(8) }, { tipo: 'evento', fecha: D(12) }]
    const e = simular({ resumen: unir(...dias), canjes, hoy: D(12) })
    expect(e.canjesInvalidos).toEqual([{ tipo: 'evento', fecha: D(8) }])
    expect(e.ultimoEvento).toBe(D(12))
  })

  it('el día libre congela las rachas y no suma XP de metas', () => {
    const dias = Array.from({ length: 7 }, (_, i) => perfecto(D(i)))
    const e = simular({ resumen: unir(...dias), canjes: [{ tipo: 'diaLibre', fecha: D(7) }], hoy: D(8) })
    expect(e.rachas.agua).toBe(7)
    expect(e.perdidas.filter((p) => p.fecha === D(7))).toHaveLength(0)
    expect(e.canjesInvalidos).toEqual([])
  })

  it('un día libre sin tokens es inválido', () => {
    const e = simular({ resumen: unir(perfecto(D(0))), canjes: [{ tipo: 'diaLibre', fecha: D(1) }], hoy: D(1) })
    expect(e.canjesInvalidos).toHaveLength(1)
  })

  it('el escudo automático gasta 4 tokens y protege la racha', () => {
    const dias = Array.from({ length: 5 }, (_, i) => perfecto(D(i)))
    const e = simular({ resumen: unir(...dias), hoy: D(6) })
    // fallan los 4 hábitos el día 5, pero con 5 tokens alcanza para un solo escudo (4 tokens)
    expect(e.escudos).toHaveLength(1)
    expect(e.perdidas).toHaveLength(3)
  })

  it('el escudo protege una racha si hay tokens y se puede rechazar', () => {
    const dias = Array.from({ length: 4 }, (_, i) => perfecto(D(i)))
    const faltaPiano = { comidas: perfecto(D(4)).comidas, agua: perfecto(D(4)).agua, caminatas: perfecto(D(4)).caminatas }
    const resumen = unir(...dias, faltaPiano)
    const con = simular({ resumen, hoy: D(5) })
    expect(con.escudos).toEqual([{ fecha: D(4), categoria: 'piano', valor: 4 }])
    expect(con.rachas.piano).toBe(4)
    const sin = simular({ resumen, canjes: [{ tipo: 'rechazoEscudo', fecha: D(4), categoria: 'piano' }], hoy: D(5) })
    expect(sin.escudos).toEqual([])
    expect(sin.perdidas).toEqual([{ fecha: D(4), categoria: 'piano', valor: 4 }])
    expect(sin.rachas.piano).toBe(0)
  })

  it('semana perfecta lunes a domingo da 3 tokens al cerrar el domingo', () => {
    const semana = Array.from({ length: 7 }, (_, i) => perfecto(D(i)))
    const e = simular({ resumen: unir(...semana), hoy: D(7) })
    expect(e.tokens).toBe(7 + 3)
    const abierta = simular({ resumen: unir(...semana), hoy: D(6) })
    expect(abierta.tokens).toBe(7)
  })

  it('una semana incompleta no da el bonus', () => {
    const semana = Array.from({ length: 7 }, (_, i) => (i === 3 ? {} : perfecto(D(i))))
    const e = simular({ resumen: unir(...semana), hoy: D(7) })
    expect(e.tokens).toBeLessThan(7)
  })

  it('el reset de nivel suma 5 tokens', () => {
    const dias = Array.from({ length: 45 }, (_, i) => perfecto(D(i)))
    const e = simular({ resumen: unir(...dias), hoy: D(44) })
    expect(e.resets).toBeGreaterThanOrEqual(1)
    // 45 días perfectos + 6 semanas cerradas * 3 + 5 por cada reset
    expect(e.tokens).toBe(45 + 18 + 5 * e.resets)
  })

  it('al editar o borrar registros el XP se ajusta porque se recalcula', () => {
    const completo = simular({ resumen: unir(perfecto(D(0))), hoy: D(0) }).xp
    const sinAgua = simular({ resumen: unir({ ...perfecto(D(0)), agua: [] }), hoy: D(0) }).xp
    expect(sinAgua).toBeLessThan(completo)
  })
})
