import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { crearDB } from '../db/database.js'
import { crearStoreRegistro } from './registro.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'

let store
beforeEach(async () => {
  let base = crearDB('test-store')
  await base.delete()
  base = crearDB('test-store')
  setActivePinia(createPinia())
  store = crearStoreRegistro(base)()
  await store.iniciar()
})

const ahora = () => `${hoyISO()}T10:00`

describe('store registro', () => {
  it('arranca vacío con valores por defecto', () => {
    expect(store.fecha).toBe(hoyISO())
    expect(store.vasoMl).toBe(500)
    expect(store.piezaActual).toBe('Clair de Lune')
    expect(store.progresoAgua.cumplida).toBe(false)
  })
  it('suma agua y marca la meta de 2 L', async () => {
    for (let i = 0; i < 4; i++) await store.agregar('agua', { ml: 500, fechaHora: ahora() })
    expect(store.progresoAgua).toMatchObject({ valor: 2000, cumplida: true })
  })
  it('cuenta comidas distintas', async () => {
    await store.agregar('comidas', { tipo: 'desayuno', descripcion: 'tostadas', fechaHora: ahora() })
    await store.agregar('comidas', { tipo: 'desayuno', descripcion: 'café', fechaHora: ahora() })
    expect(store.progresoComidas.valor).toBe(1)
  })
  it('suma minutos de caminata y piano', async () => {
    await store.agregar('caminatas', { minutos: 30, tipo: 'calle', fechaHora: ahora() })
    await store.agregar('piano', { minutos: 10, bloque: 'hanon', fechaHora: ahora() })
    expect(store.progresoCaminata.cumplida).toBe(true)
    expect(store.progresoPiano.porcentaje).toBe(33)
  })
  it('genera sugerencias ordenadas por frecuencia', async () => {
    await store.agregar('comidas', { tipo: 'almuerzo', descripcion: 'pollo', fechaHora: ahora() })
    await store.agregar('comidas', { tipo: 'cena', descripcion: 'pollo ', fechaHora: ahora() })
    await store.agregar('extras', { descripcion: 'alfajor', comida: null, fechaHora: ahora() })
    expect(store.sugerencias).toEqual(['pollo', 'alfajor'])
  })
  it('navega entre días y usa el día mostrado como fecha por defecto', async () => {
    await store.agregar('agua', { ml: 500, fechaHora: ahora() })
    await store.cambiarDia(-1)
    expect(store.fecha).toBe(sumarDias(hoyISO(), -1))
    expect(store.esHoy).toBe(false)
    expect(store.registros.agua).toHaveLength(0)
    expect(store.fechaHoraPorDefecto().startsWith(store.fecha)).toBe(true)
    await store.cambiarDia(1)
    expect(store.registros.agua).toHaveLength(1)
    expect(store.fechaHoraPorDefecto().startsWith(hoyISO())).toBe(true)
  })
  it('permite cargar un día anterior con fecha editada', async () => {
    const ayer = sumarDias(hoyISO(), -1)
    await store.agregar('agua', { ml: 500, fechaHora: `${ayer}T20:00` })
    expect(store.registros.agua).toHaveLength(0)
    await store.irAFecha(ayer)
    expect(store.registros.agua).toHaveLength(1)
  })
  it('actualiza un registro, incluso moviéndolo de día', async () => {
    await store.agregar('agua', { ml: 500, fechaHora: ahora() })
    const id = store.registros.agua[0].id
    await store.actualizar('agua', id, { ml: 750 })
    expect(store.registros.agua[0].ml).toBe(750)
    await store.actualizar('agua', id, { fechaHora: `${sumarDias(hoyISO(), -1)}T09:00` })
    expect(store.registros.agua).toHaveLength(0)
  })
  it('actualizar una comida refresca las sugerencias', async () => {
    await store.agregar('comidas', { tipo: 'cena', descripcion: 'pizza', fechaHora: ahora() })
    await store.actualizar('comidas', store.registros.comidas[0].id, { descripcion: 'pasta' })
    expect(store.sugerencias).toEqual(['pasta'])
  })
  it('carga el resumen del mes para el calendario', async () => {
    const [y, m] = hoyISO().split('-').map(Number)
    for (let i = 0; i < 4; i++) await store.agregar('agua', { ml: 500, fechaHora: ahora() })
    await store.cargarResumenMes(y, m)
    expect(store.resumenMes[hoyISO()]).toMatchObject({ aguaMl: 2000, cumplidas: 1 })
    await store.cargarResumenMes(y - 1, m)
    expect(store.resumenMes).toEqual({})
  })
  it('elimina registros', async () => {
    await store.agregar('agua', { ml: 500, fechaHora: ahora() })
    await store.eliminar('agua', store.registros.agua[0].id)
    expect(store.registros.agua).toHaveLength(0)
  })
  it('guarda ajustes', async () => {
    await store.guardarConfig('vasoMl', 250)
    await store.guardarConfig('piezaActual', 'Gymnopédie')
    expect(store.vasoMl).toBe(250)
    expect(store.piezaActual).toBe('Gymnopédie')
  })
  it('los efectos están activados por defecto y se pueden apagar', async () => {
    expect(store.efectos).toBe(true)
    await store.guardarConfig('efectos', false)
    expect(store.efectos).toBe(false)
  })
})
