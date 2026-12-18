import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import Dexie from 'dexie'
import { crearDB } from './database.js'

describe('crearDB', () => {
  it('guarda y lee un valor de configuración', async () => {
    const db = crearDB('test-db')
    await db.config.put({ clave: 'recordatorioBackupDias', valor: 7 })
    expect((await db.config.get('recordatorioBackupDias')).valor).toBe(7)
    await db.delete()
  })
  it('incluye las tablas de hábitos', () => {
    const db = crearDB('test-db-2')
    expect(db.tables.map((t) => t.name).sort()).toEqual(['agua', 'canjes', 'comidas', 'config', 'extras', 'medicamentos', 'minutos', 'pesos', 'tomas'])
  })
  it('migra caminatas y piano de la versión 3 a la tabla minutos', async () => {
    const viejo = new Dexie('test-db-migra')
    viejo.version(3).stores({
      config: 'clave', comidas: '++id, fecha, tipo', extras: '++id, fecha', agua: '++id, fecha',
      caminatas: '++id, fecha', piano: '++id, fecha', canjes: '++id, fecha, tipo'
    })
    await viejo.table('caminatas').add({ minutos: 30, tipo: 'calle', fecha: '2026-12-01', fechaHora: '2026-12-01T10:00' })
    await viejo.table('caminatas').add({ minutos: 20, tipo: 'caminadora', fecha: '2026-12-02', fechaHora: '2026-12-02T10:00' })
    await viejo.table('piano').add({ minutos: 10, bloque: 'hanon', fecha: '2026-12-01', fechaHora: '2026-12-01T11:00' })
    await viejo.table('piano').add({ minutos: 15, bloque: 'pieza', pieza: 'Gymnopédie', fecha: '2026-12-01', fechaHora: '2026-12-01T12:00' })
    await viejo.table('config').put({ clave: 'piezaActual', valor: 'Gymnopédie' })
    viejo.close()

    const db = crearDB('test-db-migra')
    const filas = (await db.minutos.toArray()).sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
    expect(filas.map((f) => [f.habitoId, f.minutos, f.opcion])).toEqual([
      ['caminata', 30, 'Calle'],
      ['piano', 10, 'Hanon (precalentamiento)'],
      ['piano', 15, 'Gymnopédie'],
      ['caminata', 20, 'Caminadora']
    ])
    expect(db.tables.map((t) => t.name)).not.toContain('caminatas')
    const habitos = (await db.config.get('habitos')).valor
    expect(habitos.find((h) => h.id === 'piano').opciones).toEqual(['Hanon (precalentamiento)', 'Gymnopédie'])
    await db.delete()
  })
})
