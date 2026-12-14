import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import TarjetaHabito from './TarjetaHabito.vue'
import HojaCarga from './HojaCarga.vue'
import ListaRegistros from './ListaRegistros.vue'
import FormComida from './FormComida.vue'
import FormExtra from './FormExtra.vue'
import FormAgua from './FormAgua.vue'
import FormMinutos from './FormMinutos.vue'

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
    const w = mount(HojaCarga, { props: { titulo: 'T' }, slots: { default: '<p>hola</p>' } })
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
    await w.find('button').trigger('click')
    expect(w.emitted('eliminar')[0]).toEqual([item])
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
  const opciones = [{ valor: 'a', texto: 'A' }, { valor: 'b', texto: 'B' }]
  it('usa atajos y guarda', async () => {
    const w = mount(FormMinutos, { props: { opciones, fechaHoraInicial: FH } })
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')).toBeUndefined()
    await w.findAll('.atajos button')[2].trigger('click')
    await w.find('select').setValue('b')
    await w.find('form').trigger('submit')
    expect(w.emitted('guardar')[0][0]).toEqual({ minutos: 30, opcion: 'b', fechaHora: FH })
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
