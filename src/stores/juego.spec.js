import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { crearDB } from '../db/database.js'
import { crearStoreJuego } from './juego.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'

let base, juego
const hoy = hoyISO()
const D = (n) => sumarDias(hoy, n)

async function cargarPerfecto(fecha) {
  for (const tipo of ['desayuno', 'almuerzo', 'merienda', 'cena']) {
    await base.comidas.add({ tipo, descripcion: 'x', fecha, fechaHora: `${fecha}T10:00` })
  }
  await base.agua.add({ ml: 2000, fecha, fechaHora: `${fecha}T10:00` })
  await base.minutos.add({ habitoId: 'caminata', minutos: 30, opcion: 'Calle', fecha, fechaHora: `${fecha}T10:00` })
  await base.minutos.add({ habitoId: 'piano', minutos: 30, opcion: 'Hanon (precalentamiento)', fecha, fechaHora: `${fecha}T10:00` })
}

beforeEach(async () => {
  base = crearDB('test-juego')
  await base.delete()
  base = crearDB('test-juego')
  setActivePinia(createPinia())
  juego = crearStoreJuego(base)()
})

describe('store juego', () => {
  it('arranca en el estado inicial', async () => {
    await juego.iniciar()
    expect(juego.estado).toMatchObject({ xp: 0, nivel: 1, tokens: 0 })
    expect(juego.novedades).toEqual({ escudos: [], perdidas: [] })
  })

  it('la primera vez no muestra el pasado y guarda vistoHasta = ayer', async () => {
    await cargarPerfecto(D(-5))
    await juego.iniciar()
    expect(juego.novedades.perdidas).toEqual([])
    expect(juego.vistoHasta).toBe(D(-1))
  })

  it('detecta rachas perdidas desde la última vez y las marca como vistas', async () => {
    await cargarPerfecto(D(-5))
    await base.config.put({ clave: 'vistoHasta', valor: D(-5) })
    await juego.iniciar()
    expect(juego.novedades.perdidas.length).toBeGreaterThan(0)
    expect(juego.novedades.perdidas[0].fecha > D(-5)).toBe(true)
    await juego.marcarVisto()
    expect(juego.novedades.perdidas).toEqual([])
    expect(juego.vistoHasta).toBe(D(-1))
  })

  it('encola celebraciones: XP, meta cumplida y nivel', async () => {
    await juego.iniciar()
    await cargarPerfecto(hoy)
    await juego.recalcular()
    const tipos = juego.celebraciones.map((c) => c.tipo)
    expect(tipos[0]).toBe('xp')
    expect(tipos.filter((t) => t === 'meta')).toHaveLength(4)
    expect(juego.siguienteCelebracion().tipo).toBe('xp')
    // quedan las 4 metas y el nivel que se alcanzó con los 3100 XP del día
    expect(juego.celebraciones).toHaveLength(5)
  })

  it('celebra el cambio de nivel', async () => {
    await juego.iniciar()
    await base.agua.add({ ml: 100, fecha: hoy, fechaHora: `${hoy}T10:00` })
    await juego.recalcular()
    juego.celebraciones.splice(0)
    for (let i = 0; i < 4; i++) await cargarPerfecto(D(-1 - i))
    await juego.recalcular()
    expect(juego.celebraciones.some((c) => c.tipo === 'nivel')).toBe(true)
  })

  it('canjear un evento sin tokens falla y no deja rastro', async () => {
    await juego.iniciar()
    const r = await juego.canjear('evento', hoy)
    expect(r.ok).toBe(false)
    expect(r.motivo).toMatch(/tokens/)
    expect(juego.canjes).toHaveLength(0)
  })

  it('canjear con tokens funciona, no se repite y se puede quitar', async () => {
    for (let i = 1; i <= 3; i++) await cargarPerfecto(D(-i))
    await juego.iniciar()
    expect(juego.estado.tokens).toBe(3)
    const r = await juego.canjear('evento', hoy)
    expect(r).toEqual({ ok: true })
    expect(juego.estado.tokens).toBe(0)
    expect((await juego.canjear('evento', hoy)).ok).toBe(false)
    await juego.quitarCanje(juego.canjes[0].id)
    expect(juego.estado.tokens).toBe(3)
  })

  it('no permite canjear un día futuro', async () => {
    await juego.iniciar()
    expect((await juego.canjear('diaLibre', D(1))).ok).toBe(false)
  })

  it('el día libre sin tokens da su propio motivo', async () => {
    await juego.iniciar()
    const r = await juego.canjear('diaLibre', hoy)
    expect(r).toEqual({ ok: false, motivo: 'No alcanzan los tokens.' })
  })

  it('rechazar un escudo hace perder la racha y la agrega a las novedades', async () => {
    for (let i = 5; i >= 2; i--) await cargarPerfecto(D(-i))
    for (const tipo of ['desayuno', 'almuerzo', 'merienda', 'cena']) {
      await base.comidas.add({ tipo, descripcion: 'x', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    }
    await base.agua.add({ ml: 2000, fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await base.minutos.add({ habitoId: 'caminata', minutos: 30, opcion: 'Calle', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await base.config.put({ clave: 'vistoHasta', valor: D(-2) })
    await juego.iniciar()
    expect(juego.novedades.escudos).toHaveLength(1)
    expect(juego.novedades.escudos[0].categoria).toBe('piano')
    await juego.rechazarEscudo(D(-1), 'piano')
    expect(juego.novedades.escudos).toEqual([])
    expect(juego.novedades.perdidas).toHaveLength(1)
    expect(juego.estado.rachas.piano).toBe(0)
  })
})
