import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { crearDB } from './database.js'
import { crearRepositorio } from './repositorio.js'

let db, repo
beforeEach(async () => {
  db = crearDB('test-repo')
  await db.delete()
  db = crearDB('test-repo')
  repo = crearRepositorio(db, 'agua')
})

describe('repositorio', () => {
  it('agrega y lista por fecha ordenado por hora', async () => {
    await repo.agregar({ ml: 500, fechaHora: '2026-01-05T15:00' })
    await repo.agregar({ ml: 250, fechaHora: '2026-01-05T08:00' })
    await repo.agregar({ ml: 100, fechaHora: '2026-01-06T08:00' })
    const dia = await repo.listarPorFecha('2026-01-05')
    expect(dia.map((r) => r.ml)).toEqual([250, 500])
    expect(await repo.listarTodos()).toHaveLength(3)
  })
  it('actualiza y recalcula la fecha', async () => {
    const id = await repo.agregar({ ml: 500, fechaHora: '2026-01-05T08:00' })
    await repo.actualizar(id, { fechaHora: '2026-01-07T09:00' })
    expect(await repo.listarPorFecha('2026-01-05')).toHaveLength(0)
    expect(await repo.listarPorFecha('2026-01-07')).toHaveLength(1)
    await repo.actualizar(id, { ml: 750 })
    expect((await repo.listarPorFecha('2026-01-07'))[0].ml).toBe(750)
  })
  it('lista entre dos fechas incluyendo los extremos', async () => {
    for (const f of ['2026-01-04', '2026-01-05', '2026-01-06', '2026-01-07']) {
      await repo.agregar({ ml: 1, fechaHora: `${f}T08:00` })
    }
    const r = await repo.listarEntre('2026-01-05', '2026-01-06')
    expect(r.map((x) => x.fecha).sort()).toEqual(['2026-01-05', '2026-01-06'])
  })
  it('elimina', async () => {
    const id = await repo.agregar({ ml: 500, fechaHora: '2026-01-05T08:00' })
    await repo.eliminar(id)
    expect(await repo.listarTodos()).toHaveLength(0)
  })
})
