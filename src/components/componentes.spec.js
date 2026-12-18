import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import TarjetaHabito from './TarjetaHabito.vue'
import HojaCarga from './HojaCarga.vue'
import ListaRegistros from './ListaRegistros.vue'
import FormComida from './FormComida.vue'
import FormExtra from './FormExtra.vue'
import FormAgua from './FormAgua.vue'
import FormMinutos from './FormMinutos.vue'
import TabBar from './TabBar.vue'

const FH = '2026-01-05T10:00'
afterEach(() => vi.useRealTimers())

describe('TarjetaHabito', () => {
  it('muestra datos y emite abrir', async () => {
    const w = mount(TarjetaHabito, { props: { titulo: 'Agua', resumen: '500 de 2000 ml', porcentaje: 25 } })
    expect(w.text()).toContain('Agua')
    expect(w.find('.relleno').attributes('style')).toContain('25%')
    await w.trigger('click')
    expect(w.emitted('abrir')).toHaveLength(1)
  })
  it('marca la tarjeta cumplida', () => {
    const w = mount(TarjetaHabito, { props: { titulo: 'x', resumen: 'y', cumplida: true } })
    expect(w.classes()).toContain('cumplida')
  })
})

describe('HojaCarga', () => {
  it('emite cerrar con el botón y con el fondo', async () => {
    const w = mount(HojaCarga, { props: { titulo: 'T' }, slots: { default: '<p>hola</p>' }, global: { stubs: { teleport: true } } })
    expect(w.text()).toContain('hola')
    await w.find('.cerrar').trigger('click')
    await w.find('.fondo').trigger('click')
    expect(w.emitted('cerrar')).toHaveLength(2)
  })
})

describe('ListaRegistros', () => {
  it('muestra mensaje vacío y lista con eliminar', async () => {
    expect(mount(ListaRegistros, { props: { items: [] } }).text()).toContain('Sin registros')
    const item = { id: 1, tabla: 'agua', hora: '10:00', texto: '500 ml' }
    const w = mount(ListaRegistros, { props: { items: [item] } })
    await w.find('button[aria-label^=Eliminar]').trigger('click')
    expect(w.emitted('eliminar')[0]).toEqual([item])
    await w.find('button[aria-label^=Editar]').trigger('click')
    expect(w.emitted('editar')[0]).toEqual([item])
  })
})

describe('FormComida', () => {
  it('no guarda sin descripción y guarda con ella', async () => {
    const w = mount(FormComida, { props: { fechaHoraInicial: FH, sugerencias: ['pollo'] } })
    expect(w.find('button[type=submit]').attributes('disabled')).toBeDefined()
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')).toBeUndefined()
    await w.find('input[list]').setValue('  tostadas ')
    await w.find('select').setValue('merienda')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ tipo: 'merienda', descripcion: 'tostadas', fechaHora: FH })
    expect(w.find('input[list]').element.value).toBe('')
  })
})

describe('FormExtra', () => {
  it('guarda con comida asociada o sin ella', async () => {
    const w = mount(FormExtra, { props: { fechaHoraInicial: FH } })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')).toBeUndefined()
    await w.find('input[list]').setValue('alfajor')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ descripcion: 'alfajor', comida: null, fechaHora: FH })
    await w.find('input[list]').setValue('flan')
    await w.find('select').setValue('cena')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[1][0].comida).toBe('cena')
  })
})

describe('FormAgua', () => {
  it('suma un vaso o ml libres', async () => {
    const w = mount(FormAgua, { props: { vasoMl: 500, fechaHoraInicial: FH } })
    await w.find('.grande').trigger('click')
    expect(w.emitted('guardar')[0][0]).toEqual({ ml: 500, fechaHora: FH })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')).toHaveLength(1)
    await w.find('input[type=number]').setValue(330)
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[1][0]).toEqual({ ml: 330, fechaHora: FH })
  })
})

describe('FormMinutos', () => {
  const opciones = ['A', 'B']
  it('usa atajos y guarda', async () => {
    const w = mount(FormMinutos, { props: { opciones, fechaHoraInicial: FH } })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')).toBeUndefined()
    await w.findAll('.atajos button')[2].trigger('click')
    await w.find('select').setValue('B')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ minutos: 30, opcion: 'B', fechaHora: FH })
  })
  it('el cronómetro completa los minutos', async () => {
    vi.useFakeTimers()
    const w = mount(FormMinutos, { props: { opciones, fechaHoraInicial: FH } })
    const iniciar = w.findAll('.cronometro button')[0]
    await iniciar.trigger('click')
    await iniciar.trigger('click')
    vi.advanceTimersByTime(125000)
    await w.vm.$nextTick()
    expect(w.find('.tiempo').text()).toBe('02:05')
    await w.find('.cronometro button').trigger('click')
    expect(w.find('input[type=number]').element.value).toBe('2')
    expect(w.find('.tiempo').text()).toBe('00:00')
    w.unmount()
  })
})

describe('formularios en modo edición', () => {
  const FH2 = '2026-01-04T08:30'
  it('FormComida precarga y no se vacía al guardar', async () => {
    const registro = { tipo: 'cena', descripcion: 'pizza', fechaHora: FH2 }
    const w = mount(FormComida, { props: { fechaHoraInicial: FH, registro } })
    expect(w.find('input[list]').element.value).toBe('pizza')
    expect(w.find('button[type=submit]').text()).toBe('Guardar cambios')
    await w.find('input[list]').setValue('pasta')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ tipo: 'cena', descripcion: 'pasta', fechaHora: FH2 })
    expect(w.find('input[list]').element.value).toBe('pasta')
  })
  it('FormExtra precarga comida asociada', async () => {
    const registro = { descripcion: 'flan', comida: 'cena', fechaHora: FH2 }
    const w = mount(FormExtra, { props: { fechaHoraInicial: FH, registro } })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ descripcion: 'flan', comida: 'cena', fechaHora: FH2 })
  })
  it('FormAgua oculta el botón de vaso y precarga ml', async () => {
    const w = mount(FormAgua, { props: { vasoMl: 500, fechaHoraInicial: FH, registro: { ml: 330, fechaHora: FH2 } } })
    expect(w.find('.grande').exists()).toBe(false)
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ ml: 330, fechaHora: FH2 })
  })
  it('FormMinutos precarga minutos y opción', async () => {
    const opciones = ['Hanon', 'Pieza']
    const w = mount(FormMinutos, { props: { opciones, fechaHoraInicial: FH, registro: { opcion: 'Pieza', minutos: 25, fechaHora: FH2 } } })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ minutos: 25, opcion: 'Pieza', fechaHora: FH2 })
  })
  it('FormMinutos sin opciones no muestra selector y conserva una opción que ya no existe', async () => {
    const sin = mount(FormMinutos, { props: { fechaHoraInicial: FH } })
    expect(sin.find('select').exists()).toBe(false)
    await sin.findAll('.atajos button')[0].trigger('click')
    await sin.find('form').trigger('submit')
    expect(sin.emitted('guardar')[0][0]).toEqual({ minutos: 10, opcion: null, fechaHora: FH })
    const vieja = mount(FormMinutos, { props: { opciones: ['Nueva'], fechaHoraInicial: FH, registro: { opcion: 'Vieja', minutos: 5, fechaHora: FH2 } } })
    expect(vieja.findAll('option').map((o) => o.text())).toEqual(['Vieja', 'Nueva'])
  })
})

describe('TabBar', () => {
  it('marca la pestaña activa y emite el cambio', async () => {
    const w = mount(TabBar, { props: { activa: 'hoy' } })
    const botones = w.findAll('button')
    expect(botones[0].classes()).toContain('activa')
    expect(botones).toHaveLength(5)
    expect(botones[3].text()).toBe('Gastos')
    await botones[4].trigger('click')
    expect(w.emitted('cambiar')[0]).toEqual(['ajustes'])
  })
})
