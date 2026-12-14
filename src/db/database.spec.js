import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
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
    expect(db.tables.map((t) => t.name).sort()).toEqual(['agua', 'caminatas', 'canjes', 'comidas', 'config', 'extras', 'piano'])
  })
})
