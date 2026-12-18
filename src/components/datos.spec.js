import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '../db/database.js'
import { useDatosStore } from '../stores/datos.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'
import CartelBackup from './CartelBackup.vue'
import SeccionBackup from './SeccionBackup.vue'
import SeccionExportar from './SeccionExportar.vue'

const hoy = hoyISO()
const D = (n) => sumarDias(hoy, n)
let pinia, datos

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
  pinia = createPinia()
  setActivePinia(pinia)
  datos = useDatosStore()
  navigator.canShare = vi.fn(() => true)
  navigator.share = vi.fn(() => Promise.resolve())
})
afterEach(() => vi.restoreAllMocks())

const montar = (comp) => mount(comp, { global: { plugins: [pinia] } })

describe('CartelBackup', () => {
  it('no aparece si no hace falta', async () => {
    await datos.iniciar()
    expect(montar(CartelBackup).find('.cartel').exists()).toBe(false)
  })

  it('aparece a los 7 días, lleva al backup y se descarta por hoy', async () => {
    await db.agua.add({ ml: 1, fecha: D(-8), fechaHora: `${D(-8)}T10:00` })
    await datos.iniciar()
    const w = montar(CartelBackup)
    expect(w.text()).toContain('Todavía no guardaste ninguno')
    await w.find('.ir').trigger('click')
    expect(w.emitted('ir')).toHaveLength(1)
    await w.find('.descartar').trigger('click')
    await vi.waitFor(() => expect(w.find('.cartel').exists()).toBe(false))
  })

  it('con un backup viejo muestra cuántos días pasaron', async () => {
    await db.config.put({ clave: 'ultimoBackup', valor: D(-9) })
    await datos.iniciar()
    expect(montar(CartelBackup).text()).toContain('Hace 9 días')
  })
})

describe('SeccionExportar', () => {
  async function conDatos() {
    await db.comidas.add({ tipo: 'cena', descripcion: 'pollo', fecha: hoy, fechaHora: `${hoy}T21:00` })
  }

  it('exporta un PDF del rango elegido con la hoja de compartir', async () => {
    await conDatos()
    const w = montar(SeccionExportar)
    expect(w.text()).toContain('(7 días)')
    await w.findAll('.botones button')[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toBe('Listo.'))
    const archivo = navigator.share.mock.calls[0][0].files[0]
    expect(archivo.name).toBe(`alimentacion_${D(-6)}_a_${hoy}.pdf`)
    expect(archivo.type).toBe('application/pdf')
  })

  it('exporta un Excel y avisa si el rango no tiene registros', async () => {
    const w = montar(SeccionExportar)
    await w.findAll('.botones button')[1].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toContain('no tiene registros'))
    expect(navigator.share.mock.calls[0][0].files[0].name.endsWith('.xlsx')).toBe(true)
  })

  it('el tilde «Incluir peso» viene apagado y, si se activa, el archivo lleva los pesos', async () => {
    await conDatos()
    await db.pesos.add({ kg: 78.4, fecha: hoy, fechaHora: `${hoy}T08:00` })
    const w = montar(SeccionExportar)
    const tilde = w.find('.tilde input')
    expect(tilde.element.checked).toBe(false)
    await w.findAll('.botones button')[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toBe('Listo.'))
    const sin = navigator.share.mock.calls[0][0].files[0].size
    await tilde.setValue(true)
    await w.findAll('.botones button')[0].trigger('click')
    await vi.waitFor(() => expect(navigator.share.mock.calls).toHaveLength(2))
    expect(navigator.share.mock.calls[1][0].files[0].size).toBeGreaterThan(sin)
    await w.findAll('.botones button')[1].trigger('click')
    await vi.waitFor(() => expect(navigator.share.mock.calls).toHaveLength(3))
    expect(navigator.share.mock.calls[2][0].files[0].name.endsWith('.xlsx')).toBe(true)
  })

  it('cambia el rango con los atajos', async () => {
    const w = montar(SeccionExportar)
    await w.findAll('.atajos button')[1].trigger('click')
    expect(w.text()).toContain('(14 días)')
    await w.findAll('.atajos button')[2].trigger('click')
    expect(w.text()).toContain('(30 días)')
    expect(w.text()).toContain(`Del ${D(-29)} al ${hoy}`)
  })

  it('rango personalizado: valida las fechas', async () => {
    const w = montar(SeccionExportar)
    await w.findAll('.atajos button')[3].trigger('click')
    const [desde, hasta] = w.findAll('.fechas input')
    await desde.setValue(hoy)
    await hasta.setValue(D(-2))
    expect(w.find('.error').text()).toContain('posterior')
    expect(w.findAll('.botones button')[0].attributes('disabled')).toBeDefined()
    await desde.setValue('2020-01-01')
    await hasta.setValue(hoy)
    expect(w.find('.error').text()).toContain('máximo')
    await desde.setValue(D(-3))
    expect(w.find('.error').exists()).toBe(false)
    expect(w.text()).toContain('(4 días)')
    await desde.setValue('')
    expect(w.find('.error').text()).toContain('Elegí las dos fechas')
  })

  it('informa si la exportación se cancela o falla', async () => {
    navigator.share = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })))
    const w = montar(SeccionExportar)
    await w.findAll('.botones button')[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toBe('Exportación cancelada.'))
  })
})

describe('SeccionBackup', () => {
  const archivoCon = (contenido) => ({ text: () => Promise.resolve(contenido) })
  async function elegir(w, archivo) {
    const input = w.find('input[type=file]')
    Object.defineProperty(input.element, 'files', { value: [archivo], configurable: true })
    await input.trigger('change')
  }
  const backupValido = (agua = [{ ml: 777, fecha: D(-1), fechaHora: `${D(-1)}T10:00` }]) =>
    JSON.stringify({ app: 'appHabitos', version: 1, tablas: { agua } })

  it('hace un backup y anota la fecha', async () => {
    await datos.iniciar()
    const w = montar(SeccionBackup)
    expect(w.text()).toContain('Todavía no hiciste ninguno')
    await w.find('.botones button').trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toBe('Backup guardado.'))
    expect(w.text()).toContain(`Último backup: Hoy (${hoy})`)
  })

  it('informa si se cancela el backup', async () => {
    navigator.share = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })))
    const w = montar(SeccionBackup)
    await w.find('.botones button').trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toBe('Backup cancelado.'))
  })

  it('rechaza un archivo inválido con un mensaje claro', async () => {
    const w = montar(SeccionBackup)
    await elegir(w, archivoCon('esto no es un backup'))
    await vi.waitFor(() => expect(w.find('.error').text()).toContain('no es un backup'))
    expect(w.find('.velo').exists()).toBe(false)
  })

  it('pregunta cómo restaurar y reemplaza los datos', async () => {
    await db.agua.add({ ml: 1, fecha: hoy, fechaHora: `${hoy}T08:00` })
    const w = montar(SeccionBackup)
    await elegir(w, archivoCon(backupValido()))
    await vi.waitFor(() => expect(w.find('.velo').exists()).toBe(true))
    expect(w.find('.velo').text()).toContain('1 registros de agua')
    await w.find('.peligro').trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toContain('reemplazaron'))
    expect((await db.agua.toArray()).map((a) => a.ml)).toEqual([777])
    expect(w.find('.velo').exists()).toBe(false)
  })

  it('combina sin borrar lo que ya hay', async () => {
    await db.agua.add({ ml: 1, fecha: hoy, fechaHora: `${hoy}T08:00` })
    const w = montar(SeccionBackup)
    await elegir(w, archivoCon(backupValido()))
    await vi.waitFor(() => expect(w.find('.velo').exists()).toBe(true))
    await w.findAll('.dialogo button')[1].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toContain('combinado'))
    expect(await db.agua.count()).toBe(2)
  })

  it('cancelar no cambia nada', async () => {
    const w = montar(SeccionBackup)
    await elegir(w, archivoCon(backupValido()))
    await vi.waitFor(() => expect(w.find('.velo').exists()).toBe(true))
    await w.find('.cancelar').trigger('click')
    expect(w.find('.velo').exists()).toBe(false)
    expect(await db.agua.count()).toBe(0)
  })

  it('lee archivos con FileReader si el navegador no tiene File.text()', async () => {
    const w = montar(SeccionBackup)
    await elegir(w, new File([backupValido()], 'b.json', { type: 'application/json' }))
    await vi.waitFor(() => expect(w.find('.velo').exists()).toBe(true))
  })

  it('no hace nada si no se elige archivo', async () => {
    const w = montar(SeccionBackup)
    const input = w.find('input[type=file]')
    Object.defineProperty(input.element, 'files', { value: [], configurable: true })
    await input.trigger('change')
    expect(w.find('.velo').exists()).toBe(false)
  })

  it('guarda cada cuántos días recordar, solo con valores válidos', async () => {
    await datos.iniciar()
    const w = montar(SeccionBackup)
    const input = w.find('.dias input')
    await input.setValue(14)
    await input.trigger('change')
    await vi.waitFor(() => expect(datos.recordatorioDias).toBe(14))
    await input.setValue(0)
    await input.trigger('change')
    await flushPromises()
    expect(datos.recordatorioDias).toBe(14)
  })
})
