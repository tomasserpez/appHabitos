import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { borrarTodo, crearDBGastos, dbEnBlanco, guardarTablas, hayDatos, leerTodo, TABLAS_GASTOS } from './basedatos.js'

let base
beforeEach(async () => {
  base = crearDBGastos('test-gastos-db')
  await base.delete()
  base = crearDBGastos('test-gastos-db')
})

describe('base de gastos', () => {
  it('el gestor en blanco no trae tarjetas, fijos ni movimientos', () => {
    const db = dbEnBlanco('2026-12-17')
    expect(TABLAS_GASTOS).toHaveLength(7)
    expect(db.Config.find((c) => c.clave === 'inicio').valor).toBe('2026-12')
    for (const t of TABLAS_GASTOS.filter((x) => x !== 'Config')) expect(db[t]).toEqual([])
    expect(hayDatos(db)).toBe(true)
    expect(hayDatos({ Config: [] })).toBe(false)
  })
  it('una base nueva está vacía', async () => {
    expect(hayDatos(await leerTodo(base))).toBe(false)
  })
  it('guarda y vuelve a leer, reemplazando lo anterior', async () => {
    await guardarTablas(base, datosDeEjemplo())
    expect((await leerTodo(base)).Movimientos).toHaveLength(4)
    const otro = dbEnBlanco('2026-01-01')
    await guardarTablas(base, otro)
    const leido = await leerTodo(base)
    expect(leido.Movimientos).toEqual([])
    expect(leido.Config).toHaveLength(3)
  })
  it('guardar algunas tablas deja las demás como estaban', async () => {
    await guardarTablas(base, datosDeEjemplo())
    const d = datosDeEjemplo()
    d.Movimientos = []
    await guardarTablas(base, d, ['Movimientos'])
    const leido = await leerTodo(base)
    expect(leido.Movimientos).toEqual([])
    expect(leido.Tarjetas).toHaveLength(2)
  })
  it('borrarTodo deja la base vacía', async () => {
    await guardarTablas(base, datosDeEjemplo())
    await borrarTodo(base)
    expect(hayDatos(await leerTodo(base))).toBe(false)
  })
})
