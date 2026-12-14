import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { crearDB } from '../db/database.js'
import { crearStoreDatos } from './datos.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'

let base, datos
const hoy = hoyISO()
const D = (n) => sumarDias(hoy, n)

beforeEach(async () => {
  base = crearDB('test-datos')
  await base.delete()
  base = crearDB('test-datos')
  setActivePinia(createPinia())
  datos = crearStoreDatos(base)()
  navigator.canShare = vi.fn(() => true)
  navigator.share = vi.fn(() => Promise.resolve())
})
afterEach(() => vi.restoreAllMocks())

describe('store datos', () => {
  it('sin datos no recuerda nada', async () => {
    await datos.iniciar()
    expect(datos.recordatorio.recordar).toBe(false)
    expect(datos.primerRegistro).toBeNull()
  })

  it('recuerda cuando el primer registro tiene 7 días y nunca hubo backup', async () => {
    await base.agua.add({ ml: 1, fecha: D(-8), fechaHora: `${D(-8)}T10:00` })
    await base.comidas.add({ tipo: 'cena', descripcion: 'x', fecha: D(-3), fechaHora: `${D(-3)}T10:00` })
    await datos.iniciar()
    expect(datos.primerRegistro).toBe(D(-8))
    expect(datos.recordatorio).toEqual({ recordar: true, dias: 8 })
  })

  it('hacer backup anota la fecha y apaga el recordatorio', async () => {
    await base.agua.add({ ml: 1, fecha: D(-8), fechaHora: `${D(-8)}T10:00` })
    await datos.iniciar()
    expect(await datos.hacerBackup()).toBe('compartido')
    expect(datos.ultimoBackup).toBe(hoy)
    expect((await base.config.get('ultimoBackup')).valor).toBe(hoy)
    expect(datos.recordatorio.recordar).toBe(false)
    const archivo = navigator.share.mock.calls[0][0].files[0]
    expect(archivo.name).toBe(`appHabitos_backup_${hoy}.json`)
  })

  it('si se cancela la hoja de compartir no se anota el backup', async () => {
    navigator.share = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })))
    await datos.iniciar()
    expect(await datos.hacerBackup()).toBe('cancelado')
    expect(datos.ultimoBackup).toBeNull()
  })

  it('descartar silencia el aviso por hoy y se puede cambiar cada cuántos días recordar', async () => {
    await base.agua.add({ ml: 1, fecha: D(-8), fechaHora: `${D(-8)}T10:00` })
    await datos.iniciar()
    expect(datos.recordatorio.recordar).toBe(true)
    await datos.descartarRecordatorio()
    expect(datos.recordatorio.recordar).toBe(false)
    await datos.guardarRecordatorioDias(14)
    expect(datos.recordatorioDias).toBe(14)
    const otro = crearStoreDatos(base)()
    await otro.iniciar()
    expect(otro.recordatorioDias).toBe(14)
  })

  it('restaurar recarga el estado', async () => {
    await datos.iniciar()
    const backup = {
      app: 'appHabitos', version: 1,
      tablas: { agua: [{ ml: 1, fecha: D(-9), fechaHora: `${D(-9)}T10:00` }] }
    }
    const r = await datos.restaurar(backup, 'reemplazar')
    expect(r.agua).toBe(1)
    expect(datos.primerRegistro).toBe(D(-9))
    expect(datos.leerBackup(JSON.stringify(backup)).app).toBe('appHabitos')
  })
})
