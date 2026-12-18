import { config, r2, sumar } from './logica.js'

/** Clave de Config que habilita lo avanzado (deuda, arrastre, simulador). */
export const CLAVE_AVANZADO = 'modoDeuda'

/**
 * ¿Están habilitadas las funciones de deuda? Solo cuando se cargó un Excel de gastos
 * (o un backup hecho con esas funciones habilitadas). Sin eso, el gestor muestra
 * solo gastos, ingresos, fijos, cuotas y la plata del mes, sin arrastres ni deudas.
 * @param {object} db
 * @returns {boolean}
 */
export function esAvanzado(db) {
  return config(db, CLAVE_AVANZADO) === 'SI'
}

/**
 * Copia de `db` con las funciones de deuda habilitadas.
 * @param {object} db
 * @returns {object}
 */
export function conAvanzado(db) {
  const Config = db.Config.filter((f) => f.clave !== CLAVE_AVANZADO).concat({ clave: CLAVE_AVANZADO, valor: 'SI' })
  return { ...db, Config }
}

/**
 * Plata del mes sin arrastres: sin el sobrante del mes anterior, sin saldos de tarjeta
 * sin pagar ni pagos de resúmenes. Descuenta solo las cuotas, compras y servicios con
 * tarjeta que corresponden al resumen del mes.
 * @param {object} flujo `estado.flujo` de `armarEstado`.
 * @returns {{filas: Array<[string, number]>, disponible: number, tarjetas: number}}
 */
export function resumenMesSimple(flujo) {
  const tarjetas = r2(sumar(flujo.tarjetas, (t) => (t.cuotas || 0) + (t.consumos || 0) + (t.fijos || 0)))
  const filas = [
    ['Ingresos cobrados', flujo.ingresosCobrados],
    ['Ingresos por cobrar', flujo.ingresosPendientes],
    ['Gastado (sin tarjeta)', -flujo.gastado],
    ['Fijos por pagar', -flujo.fijosPendientes],
    ['Comida por gastar', -flujo.comidaPendiente]
  ]
  if (tarjetas) filas.push(['Cuotas y compras con tarjeta', -tarjetas])
  const disponible = r2(sumar(filas, (f) => f[1]))
  return { filas, disponible, tarjetas }
}

/**
 * Avisos que se muestran sin las funciones de deuda: solo los de fijos sin monto.
 * @param {string[]} avisos
 * @returns {string[]}
 */
export function avisosSimples(avisos) {
  return avisos.filter((a) => a.startsWith('Sin monto cargado'))
}
