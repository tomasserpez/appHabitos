import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { crearDB } from '../db/database.js'
import { armarDias, armarRegistros, leerAlimentacion, leerPesos, nombreArchivo, ultimosDias } from './datos.js'
import { generarPdf } from './pdf.js'
import { generarExcel } from './excel.js'
import { entregarArchivo } from './compartir.js'

let base
beforeEach(async () => {
  base = crearDB('test-export')
  await base.delete()
  base = crearDB('test-export')
  await base.comidas.bulkAdd([
    { tipo: 'desayuno', descripcion: 'tostadas', fecha: '2026-01-05', fechaHora: '2026-01-05T08:15' },
    { tipo: 'desayuno', descripcion: 'cafe', fecha: '2026-01-05', fechaHora: '2026-01-05T08:00' },
    { tipo: 'cena', descripcion: 'pollo', fecha: '2026-01-07', fechaHora: '2026-01-07T21:00' },
    { tipo: 'cena', descripcion: 'fuera de rango', fecha: '2026-01-20', fechaHora: '2026-01-20T21:00' }
  ])
  await base.extras.bulkAdd([
    { descripcion: 'alfajor', comida: 'merienda', fecha: '2026-01-05', fechaHora: '2026-01-05T17:00' },
    { descripcion: 'helado', comida: null, fecha: '2026-01-06', fechaHora: '2026-01-06T22:00' }
  ])
})

describe('datos de exportación', () => {
  it('ultimosDias cuenta hasta hoy', () => {
    expect(ultimosDias(7, '2026-01-14')).toEqual({ desde: '2026-01-08', hasta: '2026-01-14' })
    expect(ultimosDias(1, '2026-01-14')).toEqual({ desde: '2026-01-14', hasta: '2026-01-14' })
  })

  it('leerAlimentacion respeta el rango, con extremos incluidos', async () => {
    const d = await leerAlimentacion(base, '2026-01-05', '2026-01-07')
    expect(d.comidas).toHaveLength(3)
    expect(d.extras).toHaveLength(2)
  })

  it('armarDias agrupa por día, ordena por hora e incluye días vacíos', async () => {
    const datos = await leerAlimentacion(base, '2026-01-05', '2026-01-08')
    const dias = armarDias(datos, '2026-01-05', '2026-01-08')
    expect(dias.map((d) => d.fecha)).toEqual(['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08'])
    expect(dias[0].comidas.desayuno.map((c) => c.descripcion)).toEqual(['cafe', 'tostadas'])
    expect(dias[0].comidas.almuerzo).toEqual([])
    expect(dias[0].extras).toEqual([{ hora: '17:00', descripcion: 'alfajor', comida: 'merienda' }])
    expect(dias[1].extras[0].comida).toBeNull()
    expect(dias[3].comidas.cena).toEqual([])
  })

  it('armarRegistros devuelve una lista plana ordenada', async () => {
    const datos = await leerAlimentacion(base, '2026-01-05', '2026-01-07')
    const r = armarRegistros(datos)
    expect(r).toHaveLength(5)
    expect(r[0]).toEqual({ fecha: '2026-01-05', hora: '08:00', tipo: 'Comida', comida: 'desayuno', descripcion: 'cafe' })
    expect(r.find((x) => x.descripcion === 'helado')).toMatchObject({ tipo: 'Extra', comida: '' })
  })

  it('nombreArchivo incluye el rango', () => {
    expect(nombreArchivo('2026-01-05', '2026-01-11', 'pdf')).toBe('alimentacion_2026-01-05_a_2026-01-11.pdf')
  })
})

async function dias(desde, hasta) {
  const datos = await leerAlimentacion(base, desde, hasta)
  return { dias: armarDias(datos, desde, hasta), registros: armarRegistros(datos), desde, hasta }
}
const texto = (buf, n = 5) => new TextDecoder('latin1').decode(new Uint8Array(buf).slice(0, n))

describe('leerPesos', () => {
  it('lee los pesajes del rango, del más viejo al más nuevo, con la diferencia dentro del rango', async () => {
    await base.pesos.bulkAdd([
      { kg: 79.2, fecha: '2026-01-07', fechaHora: '2026-01-07T08:00' },
      { kg: 80, fecha: '2026-01-05', fechaHora: '2026-01-05T08:00' },
      { kg: 70, fecha: '2026-02-20', fechaHora: '2026-02-20T08:00' }
    ])
    expect(await leerPesos(base, '2026-01-05', '2026-01-07')).toEqual([
      { fecha: '2026-01-05', hora: '08:00', kg: 80, diferencia: null },
      { fecha: '2026-01-07', hora: '08:00', kg: 79.2, diferencia: -0.8 }
    ])
    expect(await leerPesos(base, '2026-03-01', '2026-03-05')).toEqual([])
  })
})

describe('PDF', () => {
  it('genera un PDF válido', async () => {
    const pdf = generarPdf(await dias('2026-01-05', '2026-01-07'))
    expect(texto(pdf)).toBe('%PDF-')
    expect(pdf.byteLength).toBeGreaterThan(1000)
  })
  it('con pesos suma la sección Peso; sin pesos en el rango lo avisa', async () => {
    const pesos = [{ fecha: '2026-01-05', hora: '08:00', kg: 80, diferencia: null }, { fecha: '2026-01-07', hora: '08:00', kg: 79.2, diferencia: -0.8 }]
    const base0 = await dias('2026-01-05', '2026-01-07')
    const sin = generarPdf(base0)
    const con = generarPdf({ ...base0, pesos })
    const vacio = generarPdf({ ...base0, pesos: [] })
    expect(texto(con)).toBe('%PDF-')
    expect(con.byteLength).toBeGreaterThan(sin.byteLength)
    expect(vacio.byteLength).toBeGreaterThan(sin.byteLength)
  })
  it('agrega páginas cuando hay muchos días', async () => {
    const corto = generarPdf(await dias('2026-01-05', '2026-01-06'))
    const largo = generarPdf(await dias('2026-01-05', '2026-03-05'))
    expect(largo.byteLength).toBeGreaterThan(corto.byteLength)
    const paginas = (buf) => (new TextDecoder('latin1').decode(new Uint8Array(buf)).match(/\/Type\s*\/Page\b/g) ?? []).length
    expect(paginas(largo)).toBeGreaterThan(1)
  })
})

describe('Excel', () => {
  it('genera un .xlsx válido (zip) con las dos hojas', async () => {
    const buf = await generarExcel(await dias('2026-01-05', '2026-01-07'))
    expect(texto(buf, 2)).toBe('PK')
    expect(buf.byteLength).toBeGreaterThan(1000)
  })
  it('con pesos suma la hoja Peso', async () => {
    const base0 = await dias('2026-01-05', '2026-01-07')
    const pesos = [{ fecha: '2026-01-05', hora: '08:00', kg: 80, diferencia: null }, { fecha: '2026-01-07', hora: '08:00', kg: 79.2, diferencia: -0.8 }]
    const sin = await generarExcel(base0)
    const con = await generarExcel({ ...base0, pesos })
    expect(texto(con, 2)).toBe('PK')
    expect(con.byteLength).toBeGreaterThan(sin.byteLength)
  })
  it('funciona sin registros', async () => {
    const buf = await generarExcel({ dias: [], registros: [] })
    expect(texto(buf, 2)).toBe('PK')
  })
})

describe('entregarArchivo', () => {
  const original = { share: navigator.share, canShare: navigator.canShare }
  afterEach(() => {
    navigator.share = original.share
    navigator.canShare = original.canShare
    vi.restoreAllMocks()
  })

  it('usa la hoja de compartir si está disponible', async () => {
    navigator.canShare = vi.fn(() => true)
    navigator.share = vi.fn(() => Promise.resolve())
    expect(await entregarArchivo('a.json', '{}', 'application/json')).toBe('compartido')
    expect(navigator.share.mock.calls[0][0].files[0].name).toBe('a.json')
  })
  it('devuelve cancelado si el usuario cierra la hoja', async () => {
    navigator.canShare = vi.fn(() => true)
    navigator.share = vi.fn(() => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })))
    expect(await entregarArchivo('a.json', '{}', 'application/json')).toBe('cancelado')
  })
  it('descarga el archivo si no se puede compartir', async () => {
    navigator.canShare = undefined
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    expect(await entregarArchivo('a.json', '{}', 'application/json')).toBe('descargado')
    expect(click).toHaveBeenCalled()
  })
  it('descarga si compartir falla por otro motivo', async () => {
    navigator.canShare = vi.fn(() => true)
    navigator.share = vi.fn(() => Promise.reject(new Error('boom')))
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    expect(await entregarArchivo('a.json', '{}', 'application/json')).toBe('descargado')
  })
})
