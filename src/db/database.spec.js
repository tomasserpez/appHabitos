import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { crearDB } from './database.js'

describe('crearDB', () => {
  it('guarda y lee un valor de configuración', async () => {
    const db = crearDB('test-db')
    await db.config.put({ clave: 'recordatorioBackupDias', valor: 7 })
    const fila = await db.config.get('recordatorioBackupDias')
    expect(fila.valor).toBe(7)
    await db.delete()
  })
})
