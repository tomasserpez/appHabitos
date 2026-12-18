import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { db } from '../db/database.js'
import { useJuegoStore } from '../stores/juego.js'
import { useRegistroStore } from '../stores/registro.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'
import AgujeroNegro from './AgujeroNegro.vue'
import BarraNivel from './BarraNivel.vue'
import CelebracionHost from './CelebracionHost.vue'
import EspacioFondo from './EspacioFondo.vue'
import NovedadesHost from './NovedadesHost.vue'
import Perfil from './Perfil.vue'
import Ajustes from './Ajustes.vue'

const hoy = hoyISO()
const D = (n) => sumarDias(hoy, n)

async function perfecto(fecha) {
  for (const tipo of ['desayuno', 'almuerzo', 'merienda', 'cena']) {
    await db.comidas.add({ tipo, descripcion: 'x', fecha, fechaHora: `${fecha}T10:00` })
  }
  await db.agua.add({ ml: 2000, fecha, fechaHora: `${fecha}T10:00` })
  await db.minutos.add({ habitoId: 'caminata', minutos: 30, opcion: 'Calle', fecha, fechaHora: `${fecha}T10:00` })
  await db.minutos.add({ habitoId: 'piano', minutos: 30, opcion: 'Hanon (precalentamiento)', fecha, fechaHora: `${fecha}T10:00` })
}

let pinia, juego
beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
  pinia = createPinia()
  setActivePinia(pinia)
  juego = useJuegoStore()
})
afterEach(() => vi.useRealTimers())

const montar = (comp, props = {}) => mount(comp, { props, global: { plugins: [pinia] } })

describe('EspacioFondo', () => {
  it('dibuja nebulosas y capas de estrellas, y se aquieta sin efectos', () => {
    const w = mount(EspacioFondo)
    expect(w.findAll('.nebulosa')).toHaveLength(3)
    expect(w.findAll('.capa')).toHaveLength(3)
    expect(w.classes()).not.toContain('quieto')
    expect(mount(EspacioFondo, { props: { activo: false } }).classes()).toContain('quieto')
  })
})

describe('BarraNivel', () => {
  it('muestra nivel, categoría, XP y tokens', async () => {
    for (let i = 1; i <= 3; i++) await perfecto(D(-i))
    await juego.iniciar()
    const w = montar(BarraNivel)
    expect(w.find('.insignia').text()).toBe(String(juego.estado.nivel))
    expect(w.text()).toContain('Hierro')
    expect(w.find('.tokens').text()).toContain('3')
  })
})

describe('AgujeroNegro', () => {
  it('con efectos anima, muestra la racha y termina solo', () => {
    vi.useFakeTimers()
    const w = mount(AgujeroNegro, { props: { habito: 'Agua', valor: 9 } })
    expect(w.find('.numero').text()).toBe('9')
    expect(w.find('.cero').text()).toBe('0')
    expect(w.text()).toContain('Racha de Agua perdida')
    vi.advanceTimersByTime(4300)
    expect(w.emitted('fin')).toHaveLength(1)
  })
  it('se puede saltar tocando', async () => {
    const w = mount(AgujeroNegro, { props: { habito: 'Agua', valor: 9 } })
    await w.trigger('click')
    expect(w.emitted('fin')).toHaveLength(1)
  })
  it('en modo tranquilo no anima y espera a que toques', async () => {
    vi.useFakeTimers()
    const w = mount(AgujeroNegro, { props: { habito: 'Piano', valor: 4, efectos: false } })
    expect(w.find('.disco').exists()).toBe(false)
    expect(w.text()).toContain('4 → 0')
    vi.advanceTimersByTime(10000)
    expect(w.emitted('fin')).toBeUndefined()
    await w.find('button').trigger('click')
    expect(w.emitted('fin')).toHaveLength(1)
  })
})

describe('CelebracionHost', () => {
  it('muestra avisos de XP y meta, y pantallas grandes de a una', async () => {
    vi.useFakeTimers()
    const w = montar(CelebracionHost)
    juego.celebraciones.push(
      { tipo: 'xp', cantidad: 350 },
      { tipo: 'meta', habito: 'agua' },
      { tipo: 'nivel', nivel: 5 },
      { tipo: 'reset', resets: 1 }
    )
    await w.vm.$nextTick()
    expect(w.text()).toContain('+350 XP')
    expect(w.text()).toContain('¡Meta cumplida: Agua!')
    expect(w.find('.chispa').exists()).toBe(true)
    expect(w.find('.grande').text()).toContain('¡Nivel 5!')
    await w.find('.grande').trigger('click')
    expect(w.find('.grande').text()).toContain('¡Reset 1!')
    expect(w.find('.grande').text()).toContain('+5 tokens')
    vi.advanceTimersByTime(3300)
    await w.vm.$nextTick()
    expect(w.find('.grande').exists()).toBe(false)
    expect(w.find('.toast').exists()).toBe(false)
  })
  it('anuncia la nueva categoría', async () => {
    const w = montar(CelebracionHost)
    juego.celebraciones.push({ tipo: 'categoria', categoria: 'Cobre' })
    await w.vm.$nextTick()
    expect(w.find('.grande').text()).toContain('¡Categoría Cobre!')
  })
  it('en modo tranquilo no dibuja chispas ni ondas', async () => {
    const w = montar(CelebracionHost, { efectos: false })
    juego.celebraciones.push({ tipo: 'meta', habito: 'piano' }, { tipo: 'nivel', nivel: 2 })
    await w.vm.$nextTick()
    expect(w.find('.chispa').exists()).toBe(false)
    expect(w.find('.onda').exists()).toBe(false)
    expect(w.text()).toContain('¡Nivel 2!')
  })
})

describe('NovedadesHost', () => {
  async function conPerdidas() {
    await perfecto(D(-4))
    await db.config.put({ clave: 'vistoHasta', valor: D(-5) })
    await juego.iniciar()
  }

  it('muestra el agujero negro por cada racha perdida y marca todo como visto', async () => {
    await conPerdidas()
    expect(juego.novedades.perdidas).toHaveLength(4)
    const w = montar(NovedadesHost)
    for (let i = 0; i < 4; i++) {
      expect(w.find('.agujero').exists()).toBe(true)
      await w.find('.agujero').trigger('click')
    }
    await vi.waitFor(() => expect(juego.novedades.perdidas).toEqual([]))
    expect(juego.vistoHasta).toBe(D(-1))
    expect(w.find('.agujero').exists()).toBe(false)
  })

  it('avisa de los escudos aplicados y permite deshacerlos', async () => {
    for (let i = 5; i >= 2; i--) await perfecto(D(-i))
    for (const tipo of ['desayuno', 'almuerzo', 'merienda', 'cena']) {
      await db.comidas.add({ tipo, descripcion: 'x', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    }
    await db.agua.add({ ml: 2000, fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await db.minutos.add({ habitoId: 'caminata', minutos: 30, opcion: 'Calle', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await db.config.put({ clave: 'vistoHasta', valor: D(-2) })
    await juego.iniciar()
    const w = montar(NovedadesHost)
    expect(w.find('.velo').text()).toContain('Escudos aplicados')
    expect(w.find('.velo').text()).toContain('Piano')
    await w.find('.deshacer').trigger('click')
    await vi.waitFor(() => expect(w.find('.velo').exists()).toBe(false))
    expect(juego.novedades.perdidas).toHaveLength(1)
    expect(w.find('.agujero').exists()).toBe(true)
  })

  it('al continuar con escudos y sin pérdidas se marca como visto', async () => {
    for (let i = 5; i >= 2; i--) await perfecto(D(-i))
    for (const tipo of ['desayuno', 'almuerzo', 'merienda', 'cena']) {
      await db.comidas.add({ tipo, descripcion: 'x', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    }
    await db.agua.add({ ml: 2000, fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await db.minutos.add({ habitoId: 'caminata', minutos: 30, opcion: 'Calle', fecha: D(-1), fechaHora: `${D(-1)}T10:00` })
    await db.config.put({ clave: 'vistoHasta', valor: D(-2) })
    await juego.iniciar()
    const w = montar(NovedadesHost)
    await w.find('.seguir').trigger('click')
    await vi.waitFor(() => expect(juego.vistoHasta).toBe(D(-1)))
    expect(w.find('.velo').exists()).toBe(false)
  })

  it('sin novedades no muestra nada', async () => {
    await juego.iniciar()
    const w = montar(NovedadesHost)
    expect(w.find('.velo').exists()).toBe(false)
    expect(w.find('.agujero').exists()).toBe(false)
  })
})

describe('Perfil', () => {
  it('muestra categoría, rachas y saldo de tokens', async () => {
    for (let i = 1; i <= 3; i++) await perfecto(D(-i))
    await perfecto(hoy)
    await juego.iniciar()
    const w = montar(Perfil)
    expect(w.find('h2').text()).toBe('Hierro')
    expect(w.findAll('.rachas li')).toHaveLength(4)
    expect(w.find('.rachas li').text()).toContain('4')
    expect(w.find('.saldo').text()).toContain('4')
  })

  it('usa un evento permitido, lo muestra en la lista y lo quita con confirmación', async () => {
    for (let i = 1; i <= 3; i++) await perfecto(D(-i))
    await juego.iniciar()
    const w = montar(Perfil)
    await w.findAll('.accion button')[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.mensaje').text()).toContain('Listo'))
    expect(w.find('.saldo').text()).toContain('0')
    expect(w.find('.usados').text()).toContain('Evento permitido')
    expect(w.text()).toContain('Disponible desde')
    const confirmar = vi.spyOn(window, 'confirm')
    confirmar.mockReturnValueOnce(false)
    await w.find('.usados button').trigger('click')
    expect(w.find('.usados').exists()).toBe(true)
    confirmar.mockReturnValueOnce(true)
    await w.find('.usados button').trigger('click')
    await vi.waitFor(() => expect(w.find('.usados').exists()).toBe(false))
    expect(w.find('.saldo').text()).toContain('3')
  })

  it('no deja usar premios sin tokens y explica el motivo si falla', async () => {
    await juego.iniciar()
    const w = montar(Perfil)
    expect(w.findAll('.accion button')[0].attributes('disabled')).toBeDefined()
    expect(w.findAll('.accion button')[1].attributes('disabled')).toBeDefined()
    const r = await juego.canjear('evento', hoy)
    expect(r.ok).toBe(false)
  })
})

describe('Ajustes: efectos', () => {
  it('apaga los efectos al instante', async () => {
    const registro = useRegistroStore()
    await registro.iniciar()
    const w = montar(Ajustes)
    const check = w.find('input[type=checkbox]')
    expect(check.element.checked).toBe(true)
    await check.setValue(false)
    await vi.waitFor(() => expect(registro.efectos).toBe(false))
    await flushPromises()
  })
})
