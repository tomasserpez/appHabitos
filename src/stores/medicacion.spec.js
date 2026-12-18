import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { crearDB } from '../db/database.js'
import { crearStoreMedicacion } from './medicacion.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'

let base, store
const datos = { nombre: 'Ibuprofeno', dosis: '400 mg', nota: 'con comida', horarios: ['08:00', '20:00'], dias: [0, 1, 2, 3, 4, 5, 6] }

beforeEach(async () => {
  base = crearDB('test-medicacion')
  await base.delete()
  base = crearDB('test-medicacion')
  setActivePinia(createPinia())
  store = crearStoreMedicacion(base)()
  await store.iniciar()
})

describe('store medicacion', () => {
  it('arranca vacío', () => {
    expect(store.medicamentos).toEqual([])
    expect(store.total).toBe(0)
    expect(store.fecha).toBe(hoyISO())
  })

  it('agrega un medicamento y arma la agenda del día', async () => {
    await store.agregarMedicamento(datos)
    expect(store.vigentes).toHaveLength(1)
    expect(store.agenda.map((a) => [a.horario, a.toma])).toEqual([['08:00', null], ['20:00', null]])
    expect(store.total).toBe(2)
    expect(store.tomadas).toBe(0)
  })

  it('marca una toma con la hora real, la corrige y la deshace', async () => {
    await store.agregarMedicamento(datos)
    await store.marcarTomada(store.agenda[0])
    expect(store.tomadas).toBe(1)
    const toma = store.agenda[0].toma
    expect(toma).toMatchObject({ horario: '08:00', fecha: hoyISO() })
    expect(toma.fechaHora.startsWith(hoyISO())).toBe(true)

    await store.cambiarHora(toma.id, `${hoyISO()}T08:45`)
    expect(store.agenda[0].toma.fechaHora).toBe(`${hoyISO()}T08:45`)

    await store.desmarcar(toma.id)
    expect(store.tomadas).toBe(0)
  })

  it('marca la toma con una hora elegida y en días anteriores', async () => {
    await store.agregarMedicamento(datos)
    const ayer = sumarDias(hoyISO(), -1)
    await store.irAFecha(ayer)
    // Ayer el medicamento todavía no existía: no hay tomas previstas.
    expect(store.total).toBe(0)
    expect(store.fechaHoraPorDefecto().startsWith(ayer)).toBe(true)
    await store.irAFecha(hoyISO())
    await store.marcarTomada(store.agenda[1], `${hoyISO()}T21:10`)
    expect(store.agenda[1].toma.fechaHora).toBe(`${hoyISO()}T21:10`)
    expect(store.fechaHoraPorDefecto().startsWith(hoyISO())).toBe(true)
  })

  it('al cambiar horarios, las tomas ya registradas quedan como otras', async () => {
    await store.agregarMedicamento(datos)
    await store.marcarTomada(store.agenda[0])
    await store.editarMedicamento(store.medicamentos[0].id, { ...datos, nombre: 'Ibu', horarios: ['09:00'] })
    expect(store.medicamentos[0].nombre).toBe('Ibu')
    expect(store.agenda.map((a) => a.horario)).toEqual(['09:00'])
    expect(store.otras).toHaveLength(1)
    expect(store.otras[0]).toMatchObject({ nombre: 'Ibu', horario: '08:00' })
  })

  it('quitar conserva las tomas; si empezó hoy se elimina', async () => {
    await store.agregarMedicamento(datos)
    await store.quitarMedicamento(store.medicamentos[0].id)
    expect(store.medicamentos).toEqual([])

    // Un medicamento que empezó antes de hoy queda con fecha de fin.
    await base.medicamentos.add({
      nombre: 'Viejo', dosis: '', nota: '', desde: '2026-01-01', hasta: null,
      pautas: [{ desde: '2026-01-01', horarios: ['08:00'], dias: [0, 1, 2, 3, 4, 5, 6] }]
    })
    await store.iniciar()
    expect(store.vigentes).toHaveLength(1)
    await store.quitarMedicamento(store.medicamentos[0].id)
    expect(store.medicamentos[0].hasta).toBe(sumarDias(hoyISO(), -1))
    expect(store.vigentes).toEqual([])
    expect(store.total).toBe(0)
  })
})
