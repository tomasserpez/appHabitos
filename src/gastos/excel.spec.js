import { describe, it, expect } from 'vitest'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { ESQUEMA } from './logica.js'
import { leerExcelGastos, resumenDeDatos, tablasDeHojas, valorDeCelda } from './excel.js'

/** Arma las hojas como las lee la librería: una fila de títulos y una por registro. */
function hojasDe(db, extra = []) {
  const hojas = Object.keys(ESQUEMA).map((t) => ({
    sheet: t.toLowerCase(),
    data: [ESQUEMA[t], ...db[t].map((r) => ESQUEMA[t].map((c) => (r[c] === '' ? null : r[c])))]
  }))
  return [...extra, ...hojas]
}

describe('valorDeCelda vistas desde el Excel', () => {
  it('vacíos, textos y números', () => {
    expect(valorDeCelda(null, 'detalle')).toBe('')
    expect(valorDeCelda(undefined, 'monto')).toBe('')
    expect(valorDeCelda(12, 'detalle')).toBe('12')
    expect(valorDeCelda('15,5', 'monto')).toBe('')
    expect(valorDeCelda('15', 'monto')).toBe(15)
    expect(valorDeCelda('0.5', 'valor')).toBe('0.5')
    expect(valorDeCelda(7000, 'plan')).toBe(7000)
  })
  it('las fechas del Excel vuelven a texto, día o mes según la columna', () => {
    const d = new Date('2026-03-05T00:00:00Z')
    expect(valorDeCelda(d, 'fecha')).toBe('2026-03-05')
    expect(valorDeCelda(d, 'periodo')).toBe('2026-03')
    expect(valorDeCelda(new Date('2026-03-04T23:00:00Z'), 'vto')).toBe('2026-03-05')
  })
})

describe('tablasDeHojas', () => {
  it('reconstruye todas las tablas y se ignoran las hojas que no son del gestor', () => {
    const db = tablasDeHojas(hojasDe(datosDeEjemplo(), [{ sheet: 'libro_unico', data: [['x']] }]))
    expect(db).toEqual(datosDeEjemplo())
  })
  it('las tablas que faltan quedan vacías, pero Config es obligatoria', () => {
    const solo = hojasDe(datosDeEjemplo()).filter((h) => ['config', 'tarjetas'].includes(h.sheet))
    const db = tablasDeHojas(solo)
    expect(db.Tarjetas).toHaveLength(2)
    expect(db.Movimientos).toEqual([])
    expect(() => tablasDeHojas([{ sheet: 'otra', data: [] }])).toThrow('falta la hoja Config')
  })
  it('avisa si faltan columnas y salta las filas sin id', () => {
    const hojas = hojasDe(datosDeEjemplo())
    hojas.find((h) => h.sheet === 'fijos').data[0] = ['id', 'nombre']
    expect(() => tablasDeHojas(hojas)).toThrow('En la hoja Fijos faltan las columnas')
    const h2 = hojasDe(datosDeEjemplo())
    h2.find((h) => h.sheet === 'tarjetas').data.push([null, 'vacía'])
    expect(tablasDeHojas(h2).Tarjetas).toHaveLength(2)
  })
  it('resumenDeDatos cuenta registros por tabla', () => {
    expect(resumenDeDatos(datosDeEjemplo())).toMatchObject({ Tarjetas: 2, Movimientos: 4, Cuotas: 1 })
  })
})

describe('leerExcelGastos', () => {
  it('avisa con un mensaje claro si el archivo no es un Excel', async () => {
    await expect(leerExcelGastos(new Blob(['hola'], { type: 'text/plain' }))).rejects.toThrow('Tiene que ser un Excel')
  })
})
