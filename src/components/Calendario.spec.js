import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import Calendario from './Calendario.vue'
import { db } from '../db/database.js'
import { hoyISO } from '../utils/fecha.js'
import { useRegistroStore } from '../stores/registro.js'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

async function montar() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const w = mount(Calendario, { global: { plugins: [pinia] } })
  await flushPromises()
  return w
}

describe('Calendario', () => {
  it('muestra el mes actual, marca hoy y deshabilita días futuros', async () => {
    const w = await montar()
    expect(w.find('h2').text().length).toBeGreaterThan(0)
    const hoy = Number(hoyISO().slice(8))
    expect(w.find('.celda.hoy').text()).toBe(String(hoy))
    const [y, m] = hoyISO().split('-').map(Number)
    const diasDelMes = new Date(y, m, 0).getDate()
    expect(w.findAll('.celda[disabled]')).toHaveLength(diasDelMes - hoy)
  })

  it('colorea el día según las metas cumplidas', async () => {
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useRegistroStore()
    await store.iniciar()
    for (let i = 0; i < 4; i++) await store.agregar('agua', { ml: 500, fechaHora: `${hoyISO()}T10:00` })
    const w = mount(Calendario, { global: { plugins: [pinia] } })
    await vi.waitFor(() => expect(w.find('.celda.hoy').classes()).toContain('n1'))
  })

  it('cambia de mes y emite el día elegido', async () => {
    const w = await montar()
    const titulo = w.find('h2').text()
    await w.find('button[aria-label="Mes anterior"]').trigger('click')
    expect(w.find('h2').text()).not.toBe(titulo)
    expect(w.findAll('.celda[disabled]')).toHaveLength(0)
    await w.find('.celda').trigger('click')
    expect(w.emitted('elegir')[0][0]).toMatch(/^\d{4}-\d{2}-01$/)
    await w.find('button[aria-label="Mes siguiente"]').trigger('click')
    expect(w.find('h2').text()).toBe(titulo)
  })
})
