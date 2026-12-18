import { describe, it, expect } from 'vitest'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { dbEnBlanco } from './basedatos.js'
import { armarEstado } from './logica.js'
import { avisosSimples, conAvanzado, esAvanzado, resumenMesSimple } from './modo.js'

describe('modo avanzado', () => {
  it('por defecto está apagado y solo se enciende con la marca', () => {
    expect(esAvanzado(dbEnBlanco('2026-03-01'))).toBe(false)
    expect(esAvanzado(datosDeEjemplo())).toBe(false)
    const db = conAvanzado(datosDeEjemplo())
    expect(esAvanzado(db)).toBe(true)
    expect(esAvanzado(conAvanzado(db))).toBe(true)
    expect(db.Config.filter((f) => f.clave === 'modoDeuda')).toHaveLength(1)
  })
  it('conAvanzado no modifica el original', () => {
    const db = datosDeEjemplo()
    conAvanzado(db)
    expect(esAvanzado(db)).toBe(false)
  })
})

describe('resumenMesSimple', () => {
  it('no arrastra sobrante ni pagos de tarjeta; descuenta solo lo de tarjeta del mes', () => {
    const e = armarEstado(datosDeEjemplo(), '2026-03', '2026-03-10')
    const r = resumenMesSimple(e.flujo)
    expect(r.filas.map((f) => f[0])).not.toContain('Sobrante del mes anterior')
    expect(r.filas.map((f) => f[0])).not.toContain('Pago de tarjetas')
    expect(r.filas.map((f) => f[0])).toContain('Cuotas y compras con tarjeta')
    expect(r.tarjetas).toBeGreaterThan(0)
    expect(r.disponible).toBe(r.filas.reduce((a, f) => a + f[1], 0))
    // Sin el sobrante de 460.000 que arrastra el cálculo completo.
    expect(r.disponible).toBeLessThan(e.flujo.disponible + e.flujo.pagoTarjetas)
  })
  it('sin tarjetas no agrega la fila de tarjeta', () => {
    const r = resumenMesSimple(armarEstado(dbEnBlanco('2026-03-01'), '2026-03', '2026-03-10').flujo)
    expect(r.filas.map((f) => f[0])).not.toContain('Cuotas y compras con tarjeta')
    expect(r.disponible).toBe(0)
  })
})

describe('avisosSimples', () => {
  it('deja solo los avisos de fijos sin monto', () => {
    expect(avisosSimples(['Visa: el resumen ya cerró.', 'Sin monto cargado: Gym.', 'Visa: definí cuánto pagar'])).toEqual(['Sin monto cargado: Gym.'])
  })
})
