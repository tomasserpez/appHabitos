import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from './App.vue'
import { db } from './db/database.js'
import { hoyISO } from './utils/fecha.js'

async function montar() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const w = mount(App, { global: { plugins: [pinia], stubs: { teleport: true } } })
  await flushPromises()
  // Deja terminar la carga inicial (se lee de IndexedDB) antes de que el test escriba.
  await new Promise((r) => setTimeout(r, 40))
  return w
}
const tarjeta = (w, i) => w.findAll('.tarjeta')[i]

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('App', () => {
  it('muestra el día y las cinco tarjetas en cero', async () => {
    const w = await montar()
    expect(w.find('h1').text()).toBe('Hoy')
    expect(w.findAll('.tarjeta')).toHaveLength(5)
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
    expect(w.findAll('.tarjeta')).toHaveLength(6)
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
    expect(w.findAll('.tarjeta')).toHaveLength(5)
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

  it('medicación: carga un medicamento, marca la toma con la hora y la deshace', async () => {
    const w = await montar()
    const medicacion = w.findAll('.tarjeta').at(-1)
    expect(medicacion.text()).toContain('Tocá para cargar tus medicamentos')
    await medicacion.trigger('click')
    expect(w.text()).toContain('Todavía no cargaste medicamentos')
    await w.find('.administrar').trigger('click')
    const form = w.find('.ficha form')
    const [nombre, dosis, nota, horarios] = form.findAll('input[type=text]')
    await nombre.setValue('Ibuprofeno')
    await dosis.setValue('400 mg')
    await nota.setValue('con comida')
    await horarios.setValue('8:00, 20:00')
    await form.trigger('submit')
    await vi.waitFor(() => expect(w.find('.ficha .quitar').exists()).toBe(true))
    await w.find('.volver').trigger('click')
    expect(w.text()).toContain('400 mg · con comida')
    expect(w.findAll('.tomar')).toHaveLength(2)

    await w.findAll('.tomar')[0].trigger('click')
    await vi.waitFor(() => expect(w.text()).toContain('Tomada a las'))
    await w.find('.cerrar').trigger('click')
    expect(w.findAll('.tarjeta').at(-1).text()).toContain('1 de 2 tomas')

    await w.findAll('.tarjeta').at(-1).trigger('click')
    const hoy = hoyISO()
    const hora = w.find('input[aria-label="Corregir hora real"]')
    await hora.setValue(`${hoy}T08:30`)
    await hora.trigger('change')
    await vi.waitFor(() => expect(w.text()).toContain('Tomada a las 08:30'))
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    await w.find('button[aria-label="Deshacer toma"]').trigger('click')
    await vi.waitFor(() => expect(w.findAll('.tomar')).toHaveLength(2))
  })

  it('medicación: quita un medicamento', async () => {
    const w = await montar()
    await w.findAll('.tarjeta').at(-1).trigger('click')
    await w.find('.administrar').trigger('click')
    const form = w.find('.ficha form')
    const [nombre, , , horarios] = form.findAll('input[type=text]')
    await nombre.setValue('Vitamina')
    await horarios.setValue('09:00')
    await form.trigger('submit')
    await vi.waitFor(() => expect(w.find('.ficha .quitar').exists()).toBe(true))
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
    await w.find('.ficha .quitar').trigger('click')
    await vi.waitFor(() => expect(w.findAll('.ficha')).toHaveLength(1))
  })
})
