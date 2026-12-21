import 'fake-indexeddb/auto'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import App from './App.vue'
import { db } from './db/database.js'
import { dbEnBlanco, dbGastos, guardarTablas } from './gastos/basedatos.js'
import { datosDeEjemplo } from '../tests/datosGastos.js'
import writeExcelFile from 'write-excel-file/universal-single-thread'
import { conAvanzado } from './gastos/modo.js'
import { sumarMes } from './gastos/logica.js'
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
  await Promise.all(dbGastos.tables.map((t) => t.clear()))
})

describe('App', () => {
  it('muestra el día y las cinco tarjetas en cero', async () => {
    const w = await montar()
    expect(w.find('h1').text()).toBe('Hoy')
    expect(w.findAll('.tarjeta')).toHaveLength(6)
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
    const dias = w.findAll('.celda:not([disabled])')
    await dias[0].trigger('click')
    await vi.waitFor(() => expect(w.find('.tarjetas').exists()).toBe(true))
    expect(w.find('h1').text()).not.toBe('')
  })

  it('ajustes: guarda el tamaño del vaso', async () => {
    const w = await montar()
    await w.findAll('.tabbar button')[4].trigger('click')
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
    expect(w.findAll('.tarjeta')).toHaveLength(7)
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
    expect(w.findAll('.tarjeta')).toHaveLength(6)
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
    const medicacion = w.findAll('.tarjeta').at(-2)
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
    expect(w.findAll('.tarjeta').at(-2).text()).toContain('1 de 2 tomas')

    await w.findAll('.tarjeta').at(-2).trigger('click')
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
    await w.findAll('.tarjeta').at(-2).trigger('click')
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

  describe('peso', () => {
    const tarjetaPeso = (w) => w.findAll('.tarjeta').at(-1)

    it('la tarjeta invita a cargar y después muestra el último peso', async () => {
      const w = await montar()
      expect(tarjetaPeso(w).text()).toContain('Tocá para cargar tu peso')
      await tarjetaPeso(w).trigger('click')
      expect(w.text()).toContain('Todavía no cargaste ningún peso')
      expect(w.find('button.grande').attributes('disabled')).toBeDefined()
      await w.find('input[inputmode=decimal]').setValue('78,4')
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.find('.pesaje').exists()).toBe(true))
      expect(w.find('.pesaje').text()).toContain('78,4 kg')
      await w.find('.cerrar').trigger('click')
      expect(tarjetaPeso(w).text()).toContain('Último: 78,4 kg (hoy)')
    })

    it('un peso inválido se avisa; con dos pesajes aparecen la diferencia y el gráfico; se puede borrar', async () => {
      await db.pesos.bulkAdd([
        { kg: 80, fecha: '2026-01-01', fechaHora: '2026-01-01T08:00' },
        { kg: 79.2, fecha: '2026-01-08', fechaHora: '2026-01-08T08:00' }
      ])
      const w = await montar()
      await tarjetaPeso(w).trigger('click')
      expect(w.find('svg').exists()).toBe(true)
      expect(w.find('.dif').text()).toBe('−0,8 kg')
      await w.find('input[inputmode=decimal]').setValue('1000')
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=alert]').exists()).toBe(true))
      vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
      await w.find('.eliminar').trigger('click')
      await vi.waitFor(() => expect(w.findAll('.pesaje')).toHaveLength(1))
    })

    it('corregir la fecha de un pesaje lo mueve de día', async () => {
      await db.pesos.add({ kg: 80, fecha: '2026-01-01', fechaHora: '2026-01-01T08:00' })
      const w = await montar()
      await tarjetaPeso(w).trigger('click')
      const campo = w.find('.pesaje input')
      await campo.setValue('2026-01-03T09:30')
      await campo.trigger('change')
      await vi.waitFor(async () => expect((await db.pesos.toArray())[0].fecha).toBe('2026-01-03'))
    })
  })

  describe('pestaña Gastos', () => {
    const irAGastos = async (w) => {
      await w.findAll('.tabbar button')[3].trigger('click')
      await vi.waitFor(() => expect(w.find('.gastos .barra-gastos').exists()).toBe(true))
      await vi.waitFor(() => expect(w.find('.gastos > .vacio').exists()).toBe(false))
    }
    const barra = (w) => w.findAll('.gastos .barra-gastos button')
    const textosBarra = (w) => barra(w).map((b) => b.find('.texto').text())
    const ir = (w, texto) => barra(w).find((b) => b.find('.texto').text() === texto).trigger('click')
    /** Abre una subsección de «Más» (Fijos, Tarjetas, Simular, Datos). */
    const irMas = async (w, texto) => {
      await ir(w, 'Más')
      await w.findAll('.mas .chips button').find((b) => b.text() === texto).trigger('click')
    }
    const textosMas = (w) => w.findAll('.mas .chips button').map((b) => b.text())
    /** Abre un desplegable por su título. */
    const abrir = (w, texto) => w.findAll('.desplegable .cabecera').find((b) => b.text().includes(texto)).trigger('click')
    const mesActual = (w) => w.find('.mes-nav h2').text()

    it('arranca en blanco, con barra propia y botón para volver a hábitos', async () => {
      const w = await montar()
      await irAGastos(w)
      expect(w.text()).toContain('Gestor en blanco')
      expect(textosBarra(w)).toEqual(['Hoy', 'Cargar', 'Mi mes', 'Más'])
      expect(w.find('.tabbar').exists()).toBe(false)
      await ir(w, 'Más')
      expect(textosMas(w)).toEqual(['Fijos', 'Tarjetas', 'Datos'])
      await w.find('.mas .volver').trigger('click')
      expect(w.find('h1').text()).toBe('Hoy')
      expect(w.find('.tabbar').exists()).toBe(true)
    })

    it('carga un gasto en efectivo y aparece en últimos gastos', async () => {
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Cargar')
      expect(w.text()).not.toContain('Pago de tarjeta')
      await w.find('input[type=number]').setValue(1500)
      await w.find('input[type=text]').setValue('Pan')
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('Últimos gastos'))
      expect(w.text()).toContain('Pan')
      expect(w.text()).toContain('$ 1.500')
    })

    it('un monto inválido no se guarda', async () => {
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Cargar')
      expect(w.find('button.btn').attributes('disabled')).toBeDefined()
    })

    it('con datos cargados muestra comida, vencimiento y deuda; sirve el atajo', async () => {
      await guardarTablas(dbGastos, conAvanzado(datosDeEjemplo()))
      const w = await montar()
      await irAGastos(w)
      expect(w.text()).toContain('Plata para comida')
      expect(w.text()).toContain('Vence')
      expect(w.text()).toContain('Pagado:')
      expect(w.text()).not.toContain('Gestor en blanco')
      await w.find('.chips button').trigger('click')
      expect(barra(w)[1].classes()).toContain('activa')
      expect(w.find('input[type=number]').exists()).toBe(true)
    })

    it('datos: guarda tipo de cambio y plata para comida, y borra todo con confirmación', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Datos')
      const forms = w.findAll('form')
      await forms[0].find('input').setValue(1300)
      await forms[0].trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Tipo de cambio guardado'))
      vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
      await w.find('.peligro').trigger('click')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('borrados'))
    })

    it('datos: un archivo que no es Excel muestra el error y no pide reemplazar', async () => {
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Datos')
      const input = w.find('input[type=file]')
      Object.defineProperty(input.element, 'files', { value: [new File(['hola'], 'x.xlsx')] })
      await input.trigger('change')
      await vi.waitFor(() => expect(w.find('[role=alert]').exists()).toBe(true))
      expect(w.find('.confirmar').exists()).toBe(false)
    })

    it('datos: cargar un Excel habilita Deuda y Simular; un backup sin la marca no', async () => {
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Más')
      expect(textosMas(w)).not.toContain('Simular')
      expect(textosBarra(w)).not.toContain('Deuda')
      await w.findAll('.mas .chips button').find((b) => b.text() === 'Datos').trigger('click')
      const blob = await writeExcelFile([
        { sheet: 'config', data: [['clave', 'valor'].map((value) => ({ value })), ['inicio', '2026-01'], ['tipoCambio', 1000]] },
        { sheet: 'tarjetas', data: [['id', 'nombre', 'tem', 'iva', 'plan', 'consumoEstimado', 'diaCierre', 'diaVto', 'fijosDesde'].map((value) => ({ value })), ['t1', 'Tarjeta Uno', 0.05, 0.21, 'maximo', 0, 20, 28, '']] }
      ]).toBlob()
      const input = w.findAll('input[type=file]')[0]
      Object.defineProperty(input.element, 'files', { value: [new File([blob], 'mi.xlsx')] })
      await input.trigger('change')
      await vi.waitFor(() => expect(w.find('.confirmar').exists()).toBe(true))
      expect(w.find('.confirmar').text()).toContain('1 tarjetas')
      await w.find('.confirmar .fuerte').trigger('click')
      await vi.waitFor(() => expect(textosBarra(w)).toContain('Deuda'))
      expect(textosMas(w)).toContain('Simular')
    })

    it('datos: restaurar un backup propio pide confirmar y reemplaza', async () => {
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Datos')
      const { crearBackupGastos } = await import('./gastos/backup.js')
      const archivo = new File([JSON.stringify(crearBackupGastos(datosDeEjemplo()))], 'g.json')
      const input = w.findAll('input[type=file]')[1]
      Object.defineProperty(input.element, 'files', { value: [archivo] })
      await input.trigger('change')
      await vi.waitFor(() => expect(w.find('.confirmar').exists()).toBe(true))
      expect(w.find('.confirmar').text()).toContain('2 tarjetas')
      await w.find('.confirmar .fuerte').trigger('click')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('reemplazó'))
    })

    it('Mi mes: muestra la plata del mes, navega entre meses y borra lo cargado', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Mi mes')
      expect(w.text()).toContain('Plata disponible')
      for (let i = 0; i < 36 && mesActual(w) !== 'febrero 2026'; i++) {
        await w.find('button[aria-label="Mes anterior"]').trigger('click')
      }
      expect(mesActual(w)).toBe('febrero 2026')
      await abrir(w, 'Mis gastos')
      expect(w.text()).toContain('Super')
      vi.spyOn(window, 'confirm').mockReturnValueOnce(true)
      await w.find('button[aria-label="Borrar Super"]').trigger('click')
      await vi.waitFor(() => expect(w.text()).not.toContain('Super'))
    })

    it('Mi mes: muestra las secciones del original (Entra, Sale, fijos, suscripciones, margen, categorías)', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Mi mes')
      const titulos = w.findAll('.desplegable .cabecera').map((b) => b.text())
      for (const t of ['Mis gastos', 'Entra', 'Sale', 'Gastos fijos', 'Suscripciones', 'Mi margen', 'En qué se fue']) {
        expect(titulos.some((x) => x.includes(t))).toBe(true)
      }
    })

    it('Mi mes → Entra: cambia el monto del sueldo solo ese mes o desde ahí en adelante', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Mi mes')
      const sueldo = () => w.findAll('.ingreso').find((x) => x.text().includes('Sueldo'))
      expect(sueldo().exists()).toBe(true)
      await sueldo().find('.chip-chico').trigger('click')
      await sueldo().find('input').setValue(777000)
      await sueldo().findAll('.chip')[1].trigger('click')
      await sueldo().find('form').trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('se actualizó'))
      expect(sueldo().text()).toContain('$ 777.000')
      await w.find('button[aria-label="Mes siguiente"]').trigger('click')
      await vi.waitFor(() => expect(sueldo().text()).toContain('$ 777.000'))
    })

    it('Fijos: agrega un fijo, le cambia el monto y lo edita', async () => {
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Fijos')
      expect(w.text()).toContain('Todavía no hay fijos')
      await w.find('.agregar').trigger('click')
      const f = () => w.find('form')
      await f().find('input[type=text]').setValue('Alquiler')
      await f().find('input[type=number]').setValue(100000)
      await f().trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Fijo guardado'))
      expect(w.text()).toContain('Alquiler')
      expect(w.text()).toContain('$ 100.000')
      await w.findAll('.chip').find((b) => b.text().includes('Cambiar monto')).trigger('click')
      await w.find('form input[type=number]').setValue(120000)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('$ 120.000'))
      await w.findAll('.chip').find((b) => b.text() === 'Más opciones').trigger('click')
      await w.find('form input[type=text]').setValue('Alquiler depto')
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('Alquiler depto'))
    })

    it('Fijos: un cambio de monto desde un mes no toca los meses anteriores', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Fijos')
      const mes = w.find('.mes-nav h2').text()
      await w.findAll('.fijo').find((x) => x.text().includes('Sueldo')).findAll('.chip')[0].trigger('click')
      expect(w.text()).toContain(`Desde ${mes} en adelante`)
      await w.find('form input[type=number]').setValue(999000)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('$ 999.000'))
      await w.find('button[aria-label="Mes anterior"]').trigger('click')
      await vi.waitFor(() => expect(w.findAll('.fijo').find((x) => x.text().includes('Sueldo')).find('.fila').text()).toContain('$ 400.000'))
      expect(w.text()).toContain(`desde ${mes}: $ 999.000`)
    })

    it('Fijos: un monto inválido se avisa sin romper', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Fijos')
      expect(w.text()).toContain('Sueldo')
      expect(w.text()).toContain('Ingresos fijos')
      await w.findAll('.chip').find((b) => b.text().includes('Cambiar monto')).trigger('click')
      await w.find('form input[type=number]').setValue(-5)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=alert]').exists()).toBe(true))
    })

    it('Tarjetas sin Excel: se crea con nombre y días, muestra cuotas y no ofrece nada de deuda', async () => {
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Tarjetas')
      expect(w.text()).toContain('Todavía no hay tarjetas')
      await w.find('.agregar').trigger('click')
      expect(w.find('form').findAll('input')).toHaveLength(3)
      const inputs = () => w.find('form').findAll('input')
      await inputs()[0].setValue('Visa de prueba')
      await inputs()[1].setValue(20)
      await inputs()[2].setValue(28)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('Visa de prueba'))
      expect(w.text()).toContain('No hay compras en cuotas')
      expect(w.text()).not.toContain('Resumen')
      await w.findAll('.chip').find((b) => b.text() === 'Editar tarjeta').trigger('click')
      await w.find('form input[type=text]').setValue('Visa chica')
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('Visa chica'))
      await ir(w, 'Cargar')
      expect(w.text()).not.toContain('Pago de tarjeta')
      expect(w.text()).toContain('Visa chica')
    })

    it('Tarjetas sin Excel: muestra las cuotas pendientes de la tarjeta', async () => {
      const datos = datosDeEjemplo()
      datos.Cuotas[0].primerPeriodo = sumarMes(hoyISO().slice(0, 7), 1)
      datos.Cuotas[0].fecha = hoyISO()
      await guardarTablas(dbGastos, datos)
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Tarjetas')
      expect(w.text()).toContain('Cuotas del próximo resumen')
      expect(w.text()).toContain('Heladera')
      expect(w.text()).not.toContain('TEM')
    })

    it('Tarjetas con Excel: formulario completo, resúmenes y pago de tarjeta', async () => {
      await guardarTablas(dbGastos, conAvanzado(dbEnBlanco(hoyISO())))
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Tarjetas')
      await w.find('.agregar').trigger('click')
      const inputs = () => w.find('form').findAll('input')
      expect(inputs()).toHaveLength(7)
      await inputs()[0].setValue('Visa de prueba')
      await inputs()[1].setValue(5)
      await inputs()[3].setValue(20)
      await inputs()[4].setValue(28)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.text()).toContain('Visa de prueba'))
      await w.findAll('.chip').find((b) => b.text() === 'Editar').trigger('click')
      const form = w.findAll('form').at(-1)
      await form.findAll('input')[2].setValue(90000)
      await form.trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Resumen guardado'))
      await ir(w, 'Cargar')
      expect(w.text()).toContain('Pago de tarjeta')
    })

    it('Tarjetas: un dato inválido se avisa', async () => {
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Tarjetas')
      await w.find('.agregar').trigger('click')
      const inputs = w.find('form').findAll('input')
      await inputs[0].setValue('X')
      await inputs[1].setValue(45)
      await w.find('form').trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=alert]').text()).toContain('cierre'))
    })

    it('sin Excel no hay Simular, Deuda, vencimiento, deuda ni arrastres; cargar un Excel los habilita', async () => {
      await guardarTablas(dbGastos, datosDeEjemplo())
      const w = await montar()
      await irAGastos(w)
      expect(w.text()).not.toContain('Vence')
      expect(w.text()).not.toContain('Pagado:')
      await ir(w, 'Mi mes')
      expect(w.text()).not.toContain('Sobrante del mes anterior')
      expect(w.text()).not.toContain('Pago de tarjetas')
      expect(textosBarra(w)).not.toContain('Deuda')
    })

    it('Mi mes con Excel muestra sobrante y pago de tarjetas', async () => {
      await guardarTablas(dbGastos, conAvanzado(datosDeEjemplo()))
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Mi mes')
      await abrir(w, '¿Cómo se calcula?')
      expect(w.text()).toContain('Sobrante del mes anterior')
      expect(w.text()).toContain('Pago de tarjetas')
      expect(textosBarra(w)).toContain('Deuda')
      await ir(w, 'Más')
      expect(textosMas(w)).toContain('Simular')
    })

    it('Simular: calcula el pago máximo, recalcula al escribir y guarda el pago previsto', async () => {
      await guardarTablas(dbGastos, conAvanzado(datosDeEjemplo()))
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Simular')
      // Pasa al mes del resumen real de la tarjeta (marzo de 2026).
      for (let i = 0; i < 36 && mesActual(w) !== 'marzo 2026'; i++) {
        await w.find('button[aria-label="Mes anterior"]').trigger('click')
      }
      expect(w.text()).toContain('¿Cuánto puedo pagar de la tarjeta?')
      expect(w.text()).toContain('Te queda para la tarjeta')
      expect(w.text()).toContain('Deuda total que te queda')
      const antes = w.text()
      const ingresos = w.findAll('.linea input')[0]
      await ingresos.setValue(0)
      await ingresos.trigger('input')
      expect(w.text()).not.toBe(antes)
      await w.find('.respuesta + .caja + .caja .btn').trigger('click')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Pago previsto guardado'))
    })

    it('Simular: sin resumen en ese mes lo avisa, y sin tarjetas pide crear una', async () => {
      await guardarTablas(dbGastos, conAvanzado(dbEnBlanco(hoyISO())))
      const vacio = await montar()
      await irAGastos(vacio)
      await irMas(vacio, 'Simular')
      expect(vacio.text()).toContain('Primero agregá una tarjeta')
      await guardarTablas(dbGastos, conAvanzado(datosDeEjemplo()))
      const w = await montar()
      await irAGastos(w)
      await irMas(w, 'Simular')
      for (let i = 0; i < 48 && mesActual(w) !== 'junio 2025'; i++) {
        await w.find('button[aria-label="Mes anterior"]').trigger('click')
      }
      expect(w.find('[role=alert]').exists()).toBe(true)
    })

    it('Deuda: muestra la proyección, abre el detalle de un mes y guarda plan y compras', async () => {
      await guardarTablas(dbGastos, conAvanzado(datosDeEjemplo()))
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Deuda')
      expect(w.text()).toContain('Deuda hoy')
      expect(w.text()).toContain('Cómo baja')
      const mes = w.find('button.mesdeuda')
      await mes.trigger('click')
      expect(w.find('.detalle-mes').exists()).toBe(true)
      await w.findAll('.chips button')[0].trigger('click')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Plan guardado'))
      expect(w.text()).toContain('Ahorro en')
      await abrir(w, 'Compras con tarjeta')
      const compras = w.findAll('form').find((f) => f.text().includes('Gasto por mes'))
      await compras.find('input').setValue(20000)
      await compras.trigger('submit')
      await vi.waitFor(() => expect(w.find('[role=status]').text()).toContain('Proyección actualizada'))
    })

    it('Deuda: sin tarjetas pide crear una', async () => {
      await guardarTablas(dbGastos, conAvanzado(dbEnBlanco(hoyISO())))
      const w = await montar()
      await irAGastos(w)
      await ir(w, 'Deuda')
      expect(w.text()).toContain('Primero agregá una tarjeta')
    })
  })
})
