import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { crearDB } from '../db/database.js'
import { crearStorePeso } from './peso.js'
import { aInputLocal } from '../utils/fecha.js'

let base, store
beforeEach(async () => {
  base = crearDB('test-peso')
  await base.delete()
  base = crearDB('test-peso')
  setActivePinia(createPinia())
  store = crearStorePeso(base)()
  await store.iniciar()
})

describe('store peso', () => {
  it('arranca vacío', () => {
    expect(store.historial).toEqual([])
    expect(store.ultimo).toBeNull()
    expect(store.pesadoHoy).toBe(false)
  })
  it('agrega con coma decimal, hora actual por defecto', async () => {
    await store.agregar('78,46')
    expect(store.ultimo).toMatchObject({ kg: 78.5 })
    expect(store.ultimo.fechaHora.slice(0, 10)).toBe(aInputLocal().slice(0, 10))
    expect(store.pesadoHoy).toBe(true)
  })
  it('calcula la diferencia con el pesaje anterior y un día pasado no cuenta como hoy', async () => {
    await store.agregar(80, '2026-01-01T08:00')
    await store.agregar(79.2, '2026-01-08T08:00')
    expect(store.historial.map((p) => p.diferencia)).toEqual([-0.8, null])
    expect(store.pesadoHoy).toBe(false)
  })
  it('un peso inválido avisa y no guarda', async () => {
    await expect(store.agregar('abc')).rejects.toThrow('peso válido')
    expect(store.pesos).toEqual([])
  })
  it('corrige y elimina', async () => {
    await store.agregar(80, '2026-01-01T08:00')
    const { id } = store.ultimo
    await store.cambiar(id, { kg: '79,5', fechaHora: '2026-01-02T09:00' })
    expect(store.ultimo).toMatchObject({ kg: 79.5, fecha: '2026-01-02' })
    await expect(store.cambiar(id, { kg: 0, fechaHora: '2026-01-02T09:00' })).rejects.toThrow('peso válido')
    await store.eliminar(id)
    expect(store.ultimo).toBeNull()
  })
})
