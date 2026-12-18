import { describe, it, expect } from 'vitest'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { crearBackupGastos, FORMATO_GASTOS, leerBackupGastos } from './backup.js'

describe('backup de gastos', () => {
  it('ida y vuelta conserva los datos', () => {
    const texto = JSON.stringify(crearBackupGastos(datosDeEjemplo(), new Date('2026-03-10T12:00:00Z')))
    expect(JSON.parse(texto)).toMatchObject({ app: FORMATO_GASTOS.app, version: 1, exportadoEn: '2026-03-10T12:00:00.000Z' })
    expect(leerBackupGastos(texto)).toEqual(datosDeEjemplo())
  })
  it('rechaza lo que no es un backup de gastos', () => {
    expect(() => leerBackupGastos('no es json')).toThrow('no es un backup válido')
    expect(() => leerBackupGastos('{"app":"appHabitos","tablas":{}}')).toThrow('no es un backup del gestor')
    expect(() => leerBackupGastos(JSON.stringify({ ...FORMATO_GASTOS, version: 9, tablas: {} }))).toThrow('más nueva')
    expect(() => leerBackupGastos(JSON.stringify({ ...FORMATO_GASTOS, tablas: { Config: [] } }))).toThrow('dañado')
  })
})
