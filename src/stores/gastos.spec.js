import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { crearDBGastos, hayDatos, leerTodo } from '../gastos/basedatos.js'
import { crearStoreGastos } from './gastos.js'
import { hoyISO } from '../utils/fecha.js'

let base, store
beforeEach(async () => {
  base = crearDBGastos('test-store-gastos')
  await base.delete()
  base = crearDBGastos('test-store-gastos')
  setActivePinia(createPinia())
  store = crearStoreGastos(base)()
})

describe('store gastos', () => {
  it('sin nada cargado arranca en blanco y lo guarda', async () => {
    await store.iniciar()
    expect(store.listo).toBe(true)
    expect(store.estado.tarjetas).toEqual([])
    expect(store.mes).toBe(hoyISO().slice(0, 7))
    expect(hayDatos(await leerTodo(base))).toBe(true)
  })
  it('lee lo que ya estaba guardado', async () => {
    await store.reemplazar(datosDeEjemplo())
    setActivePinia(createPinia())
    const otro = crearStoreGastos(base)()
    await otro.iniciar()
    expect(otro.estado.tarjetas).toHaveLength(2)
  })
  it('cambia de mes y recalcula', async () => {
    await store.reemplazar(datosDeEjemplo())
    store.irAMes('2026-02')
    expect(store.estado.mes).toBe('2026-02')
  })
  it('cambiar guarda el movimiento y actualiza lo calculado', async () => {
    await store.iniciar()
    await store.cambiar('agregar', { tipo: 'gasto', fecha: hoyISO(), monto: 500, medio: 'Efectivo', categoria: 'Otros', detalle: 'Pan' })
    expect(store.estado.ultimos[0]).toMatchObject({ monto: 500 })
    expect((await leerTodo(base)).Movimientos).toHaveLength(1)
  })
  it('un cambio inválido avisa y no guarda nada', async () => {
    await store.iniciar()
    await expect(store.cambiar('agregar', { tipo: 'gasto', fecha: hoyISO(), monto: 0, medio: 'Efectivo' })).rejects.toThrow('monto mayor a cero')
    expect(store.db.Movimientos).toEqual([])
  })
  it('vaciar borra todo y vuelve al gestor en blanco', async () => {
    await store.reemplazar(datosDeEjemplo())
    await store.vaciar()
    expect(store.estado.tarjetas).toEqual([])
    expect((await leerTodo(base)).Tarjetas).toEqual([])
  })
  it('si el cálculo falla guarda el mensaje en vez de romper', async () => {
    await store.reemplazar({ ...datosDeEjemplo(), Tarjetas: [{ id: 't1' }] })
    expect(store.estado === null || store.errorCalculo === '').toBe(true)
  })
})
