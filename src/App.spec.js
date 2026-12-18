import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from './App.vue'
import { db } from './db/database.js'

async function montar() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const w = mount(App, { global: { plugins: [pinia] } })
  await flushPromises()
  return w
}
const tarjeta = (w, i) => w.findAll('.tarjeta')[i]

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('App', () => {
  it('muestra el día y las cuatro tarjetas en cero', async () => {
    const w = await montar()
    expect(w.find('h1').text()).toBe('Hoy')
    expect(w.findAll('.tarjeta')).toHaveLength(4)
    expect(w.text()).toContain('0 de 2000 ml')
    expect(w.find('button[aria-label="Día siguiente"]').attributes('disabled')).toBeDefined()
  })

  it('carga agua con un vaso y actualiza la tarjeta', async () => {
    const w = await montar()
    await tarjeta(w, 1).trigger('click')
    await w.find('.grande').trigger('click')
    await vi.waitFor(() => expect(w.text()).toContain('500 de 2000 ml'))
    expect(w.find('.lista').text()).toContain('500 ml')
  })

  it('carga una comida y un extra, y alterna pestañas', async () => {
    const w = await montar()
    await tarjeta(w, 0).trigger('click')
    await w.find('input[list]').setValue('tostadas')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.text()).toContain('1 de 4 comidas'))
    await w.findAll('.pestanas button')[1].trigger('click')
    await w.find('input[list]').setValue('alfajor')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('.lista').text()).toContain('Extra: alfajor'))
  })

  it('carga caminata y piano', async () => {
    const w = await montar()
    await tarjeta(w, 2).trigger('click')
    await w.findAll('.atajos button')[0].trigger('click')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.text()).toContain('10 de 30 min'))
    await w.find('.cerrar').trigger('click')
    await tarjeta(w, 3).trigger('click')
    await w.find('select').setValue('Clair de Lune')
    await w.findAll('.atajos button')[1].trigger('click')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('.lista').text()).toContain('Clair de Lune: 15 min'))
  })

  it('elimina un registro solo si se confirma', async () => {
    const w = await montar()
    await tarjeta(w, 1).trigger('click')
    await w.find('.grande').trigger('click')
    await vi.waitFor(() => expect(w.find('.lista').exists()).toBe(true))
    const confirmar = vi.spyOn(window, 'confirm')
    confirmar.mockReturnValueOnce(false)
    await w.find('.lista button[aria-label^=Eliminar]').trigger('click')
    await flushPromises()
    expect(w.find('.lista').exists()).toBe(true)
    confirmar.mockReturnValueOnce(true)
    await w.find('.lista button[aria-label^=Eliminar]').trigger('click')
    await vi.waitFor(() => expect(w.find('.lista').exists()).toBe(false))
  })

  it('navega al día anterior y vuelve', async () => {
    const w = await montar()
    await w.find('button[aria-label="Día anterior"]').trigger('click')
    await vi.waitFor(() => expect(w.find('h1').text()).toBe('Ayer'))
    await w.find('button[aria-label="Día siguiente"]').trigger('click')
    await vi.waitFor(() => expect(w.find('h1').text()).toBe('Hoy'))
  })

  it('edita un registro y cancela la edición', async () => {
    const w = await montar()
    await tarjeta(w, 1).trigger('click')
    await w.find('.grande').trigger('click')
    await vi.waitFor(() => expect(w.find('.lista').exists()).toBe(true))
    await w.find('.lista button[aria-label^=Editar]').trigger('click')
    expect(w.text()).toContain('Editando un registro')
    expect(w.find('.grande').exists()).toBe(false)
    await w.find('.edicion button').trigger('click')
    expect(w.text()).not.toContain('Editando un registro')
    await w.find('.lista button[aria-label^=Editar]').trigger('click')
    await w.find('input[type=number]').setValue(750)
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('.lista').text()).toContain('750 ml'))
    expect(w.text()).not.toContain('Editando un registro')
  })

  it('edita un extra desde la lista de alimentación', async () => {
    const w = await montar()
    await tarjeta(w, 0).trigger('click')
    await w.findAll('.pestanas button')[1].trigger('click')
    await w.find('input[list]').setValue('flan')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('.lista').text()).toContain('Extra: flan'))
    await w.find('.lista button[aria-label^=Editar]').trigger('click')
    expect(w.find('input[list]').element.value).toBe('flan')
    expect(w.find('.pestanas').exists()).toBe(false)
  })

  it('historial: muestra el calendario y abre un día anterior', async () => {
    const w = await montar()
    await w.findAll('.tabbar button')[1].trigger('click')
    await vi.waitFor(() => expect(w.find('.calendario').exists()).toBe(true))
    const dias = w.findAll('.dia:not([disabled])')
    await dias[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.tarjetas').exists()).toBe(true))
    expect(w.find('h1').text()).not.toBe('')
  })

  it('ajustes: guarda el tamaño del vaso', async () => {
    const w = await montar()
    await w.findAll('.tabbar button')[3].trigger('click')
    await w.find('form input').setValue(250)
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('[role=status]').exists()).toBe(true))
    await w.findAll('.tabbar button')[0].trigger('click')
    await tarjeta(w, 1).trigger('click')
    expect(w.find('.grande').text()).toContain('250 ml')
  })

  it('editar hábitos: agrega uno nuevo, lo carga y lo quita sin perder el historial', async () => {
    const w = await montar()
    await w.find('.editar-habitos').trigger('click')
    expect(w.text()).toContain('Alimentación y Agua son fijos')
    const nuevo = w.findAll('.editor article').at(-1)
    await nuevo.find('input[type=text]').setValue('Dibujo')
    await nuevo.find('input[type=number]').setValue(20)
    await nuevo.find('textarea').setValue('Boceto\nColor')
    await nuevo.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.findAll('.editor article')).toHaveLength(4))
    await w.find('.cerrar').trigger('click')
    expect(w.findAll('.tarjeta')).toHaveLength(5)
    expect(w.text()).toContain('0 de 20 min')

    await tarjeta(w, 4).trigger('click')
    await w.find('select').setValue('Color')
    await w.findAll('.atajos button')[2].trigger('click')
    await w.find('form').trigger('submit')
    await vi.waitFor(() => expect(w.find('.lista').text()).toContain('Color: 30 min'))
    await w.find('.cerrar').trigger('click')

    await w.find('.editar-habitos').trigger('click')
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    await w.findAll('.editor .quitar')[2].trigger('click')
    await vi.waitFor(() => expect(w.findAll('.editor article')).toHaveLength(3))
    await w.find('.cerrar').trigger('click')
    expect(w.findAll('.tarjeta')).toHaveLength(4)
  })

  it('editar hábitos: cambia el nombre y la meta de la caminata', async () => {
    const w = await montar()
    await w.find('.editar-habitos').trigger('click')
    const caminata = w.findAll('.editor article')[0]
    await caminata.find('input[type=text]').setValue('Paseo')
    await caminata.find('input[type=number]').setValue(45)
    await caminata.find('form').trigger('submit')
    await w.find('.cerrar').trigger('click')
    await vi.waitFor(() => expect(w.text()).toContain('Paseo'))
    expect(w.text()).toContain('0 de 45 min')
  })
})
