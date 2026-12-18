/** Tipos de comida del día, en orden. */
export const COMIDAS = ['desayuno', 'almuerzo', 'merienda', 'cena']

/** Metas diarias fijas (alimentación y agua). Las de los demás hábitos viven en `habitos.js`. */
export const META = {
  comidas: 4,
  aguaMl: 2000
}

/**
 * Calcula el progreso hacia una meta.
 * @param {number} valor Lo logrado.
 * @param {number} meta Lo requerido.
 * @returns {{valor:number, meta:number, porcentaje:number, cumplida:boolean}}
 */
export function progreso(valor, meta) {
  return {
    valor,
    meta,
    porcentaje: Math.min(100, Math.round((valor / meta) * 100)),
    cumplida: valor >= meta
  }
}

/**
 * Cuenta cuántos tipos de comida distintos hay cargados.
 * @param {Array<{tipo:string}>} comidas
 * @returns {number}
 */
export function comidasDistintas(comidas) {
  return new Set(comidas.map((c) => c.tipo)).size
}

/**
 * Suma un campo numérico de una lista de registros.
 * @param {Array<object>} registros
 * @param {string} campo
 * @returns {number}
 */
export function sumar(registros, campo) {
  return registros.reduce((total, r) => total + (Number(r[campo]) || 0), 0)
}
