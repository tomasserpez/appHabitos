import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { crearDB } from '../db/database.js'
import { crearBackup, leerBackup, resumenBackup, restaurarBackup } from './backup.js'
import { evaluarRecordatorio } from './recordatorio.js'

let base
async function nueva(nombre) {
  let b = crearDB(nombre)
  await b.delete()
  b = crearDB(nombre)
  return b
}
beforeEach(async () => {
  base = await nueva('test-backup')
  await base.comidas.add({ tipo: 'cena', descripcion: 'pollo', fecha: '2026-01-05', fechaHora: '2026-01-05T21:00' })
  await base.agua.add({ ml: 500, fecha: '2026-01-05', fechaHora: '2026-01-05T10:00' })
  await base.canjes.add({ tipo: 'evento', fecha: '2026-01-05' })
  await base.config.bulkPut([
    { clave: 'vasoMl', valor: 250 },
    { clave: 'ultimoBackup', valor: '2026-01-01' },
    { clave: 'recordatorioDescartado', valor: '2026-01-02' }
  ])
})

describe('crearBackup y leerBackup', () => {
  it('incluye todas las tablas y deja afuera las claves locales', async () => {
    const b = await crearBackup(base, new Date('2026-01-10T12:00:00Z'))
    expect(b).toMatchObject({ app: 'appHabitos', version: 4, exportadoEn: '2026-01-10T12:00:00.000Z' })
    expect(b.tablas.comidas).toHaveLength(1)
    expect(b.tablas.config.map((f) => f.clave)).toEqual(['vasoMl'])
    expect(resumenBackup(b)).toMatchObject({ comidas: 1, agua: 1, canjes: 1, extras: 0, config: 1 })
  })

  it('los pesajes viajan en el backup y se restauran', async () => {
    await base.pesos.add({ kg: 78.4, fecha: '2026-01-05', fechaHora: '2026-01-05T08:00' })
    const b = await crearBackup(base)
    expect(resumenBackup(b).pesos).toBe(1)
    await base.pesos.clear()
    await restaurarBackup(base, leerBackup(JSON.stringify(b)), 'reemplazar')
    expect(await base.pesos.toArray()).toMatchObject([{ kg: 78.4, fecha: '2026-01-05' }])
  })

  it('un backup anterior sin pesos se lee igual', () => {
    const viejo = { app: 'appHabitos', version: 3, tablas: { agua: [] } }
    expect(leerBackup(JSON.stringify(viejo)).tablas.agua).toEqual([])
  })

  it('leerBackup acepta un backup propio', async () => {
    const b = await crearBackup(base)
    expect(leerBackup(JSON.stringify(b)).tablas.agua).toHaveLength(1)
  })

  it('leerBackup rechaza archivos inválidos con un mensaje claro', () => {
    expect(() => leerBackup('no es json')).toThrow('no es un backup válido')
    expect(() => leerBackup('{"foo":1}')).toThrow('no es un backup de appHabitos')
    expect(() => leerBackup(JSON.stringify({ app: 'appHabitos', version: 1 }))).toThrow('no es un backup de appHabitos')
    expect(() => leerBackup(JSON.stringify({ app: 'appHabitos', version: 99, tablas: {} }))).toThrow('más nueva')
    expect(() => leerBackup(JSON.stringify({ app: 'appHabitos', version: 1, tablas: { agua: 5 } }))).toThrow('dañado')
  })
})

describe('restaurarBackup', () => {
  it('reemplazar deja exactamente lo del archivo y conserva las claves locales', async () => {
    const backup = await crearBackup(base)
    const otra = await nueva('test-backup-2')
    await otra.agua.add({ ml: 999, fecha: '2026-02-01', fechaHora: '2026-02-01T10:00' })
    await otra.config.put({ clave: 'ultimoBackup', valor: '2026-02-02' })
    const r = await restaurarBackup(otra, backup, 'reemplazar')
    expect(r.agua).toBe(1)
    expect((await otra.agua.toArray()).map((a) => a.ml)).toEqual([500])
    expect((await otra.comidas.toArray())).toHaveLength(1)
    expect((await otra.config.get('vasoMl')).valor).toBe(250)
    expect((await otra.config.get('ultimoBackup')).valor).toBe('2026-02-02')
  })

  it('combinar agrega lo nuevo sin duplicar y sin pisar la configuración', async () => {
    const backup = await crearBackup(base)
    const otra = await nueva('test-backup-3')
    await otra.agua.add({ ml: 500, fecha: '2026-01-05', fechaHora: '2026-01-05T10:00' }) // igual al del backup
    await otra.agua.add({ ml: 999, fecha: '2026-02-01', fechaHora: '2026-02-01T10:00' })
    await otra.config.put({ clave: 'vasoMl', valor: 330 })
    const r = await restaurarBackup(otra, backup, 'combinar')
    expect(r).toMatchObject({ agua: 0, comidas: 1, canjes: 1, config: 0 })
    expect(await otra.agua.count()).toBe(2)
    expect((await otra.config.get('vasoMl')).valor).toBe(330)
  })

  it('combinar dos veces seguidas no duplica', async () => {
    const backup = await crearBackup(base)
    const otra = await nueva('test-backup-4')
    await restaurarBackup(otra, backup, 'combinar')
    const segunda = await restaurarBackup(otra, backup, 'combinar')
    expect(segunda).toMatchObject({ comidas: 0, agua: 0, canjes: 0 })
    expect(await otra.comidas.count()).toBe(1)
  })

  it('combinar agrega las claves de configuración que faltan', async () => {
    const backup = await crearBackup(base)
    const otra = await nueva('test-backup-5')
    const r = await restaurarBackup(otra, backup, 'combinar')
    expect(r.config).toBe(1)
    expect((await otra.config.get('vasoMl')).valor).toBe(250)
  })
})

describe('evaluarRecordatorio', () => {
  const hoy = '2026-01-20'
  it('no recuerda sin datos ni backup', () => {
    expect(evaluarRecordatorio({ ultimoBackup: null, primerRegistro: null, hoy })).toEqual({ recordar: false, dias: null })
  })
  it('cuenta desde el último backup', () => {
    expect(evaluarRecordatorio({ ultimoBackup: '2026-01-14', primerRegistro: '2025-12-01', hoy })).toEqual({ recordar: false, dias: 6 })
    expect(evaluarRecordatorio({ ultimoBackup: '2026-01-13', primerRegistro: '2025-12-01', hoy })).toEqual({ recordar: true, dias: 7 })
  })
  it('sin backup cuenta desde el primer registro', () => {
    expect(evaluarRecordatorio({ ultimoBackup: null, primerRegistro: '2026-01-10', hoy }).recordar).toBe(true)
    expect(evaluarRecordatorio({ ultimoBackup: null, primerRegistro: '2026-01-18', hoy }).recordar).toBe(false)
  })
  it('respeta los días configurados y el descarte del día', () => {
    expect(evaluarRecordatorio({ ultimoBackup: '2026-01-17', primerRegistro: null, hoy, dias: 3 }).recordar).toBe(true)
    expect(evaluarRecordatorio({ ultimoBackup: '2026-01-01', primerRegistro: null, hoy, descartadoHasta: hoy }).recordar).toBe(false)
    expect(evaluarRecordatorio({ ultimoBackup: '2026-01-01', primerRegistro: null, hoy, descartadoHasta: '2026-01-19' }).recordar).toBe(true)
  })

  it('convierte un backup de la versión 1 (caminatas y piano) a minutos', () => {
    const v1 = {
      app: 'appHabitos', version: 1,
      tablas: {
        caminatas: [{ id: 1, minutos: 30, tipo: 'calle', fecha: '2026-01-05', fechaHora: '2026-01-05T10:00' }],
        piano: [
          { id: 1, minutos: 10, bloque: 'hanon', fecha: '2026-01-05', fechaHora: '2026-01-05T11:00' },
          { id: 2, minutos: 20, bloque: 'pieza', pieza: 'Gymnopédie', fecha: '2026-01-05', fechaHora: '2026-01-05T12:00' }
        ],
        config: [{ clave: 'piezaActual', valor: 'Gymnopédie' }]
      }
    }
    const b = leerBackup(JSON.stringify(v1))
    expect(b.version).toBe(4)
    expect(b.tablas.caminatas).toBeUndefined()
    expect(b.tablas.minutos.map((m) => [m.habitoId, m.opcion, m.minutos])).toEqual([
      ['caminata', 'Calle', 30], ['piano', 'Hanon (precalentamiento)', 10], ['piano', 'Gymnopédie', 20]
    ])
    expect(b.tablas.minutos[0].id).toBeUndefined()
    const habitos = b.tablas.config.find((f) => f.clave === 'habitos').valor
    expect(habitos.find((h) => h.id === 'piano').opciones).toEqual(['Hanon (precalentamiento)', 'Gymnopédie'])
  })
})
