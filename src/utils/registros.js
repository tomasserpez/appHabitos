import { horaDe } from './fecha.js'

const TEXTO_COMIDA = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', merienda: 'Merienda', cena: 'Cena' }

/**
 * Convierte un registro en un texto para mostrar en listas.
 * @param {'comidas'|'extras'|'agua'|'caminatas'|'piano'} tabla
 * @param {object} r Registro guardado.
 * @returns {{id:number, hora:string, texto:string}}
 */
export function formatearRegistro(tabla, r) {
  let texto
  if (tabla === 'comidas') {
    texto = `${TEXTO_COMIDA[r.tipo]}: ${r.descripcion}`
  } else if (tabla === 'extras') {
    const donde = r.comida ? ` (${TEXTO_COMIDA[r.comida]})` : ''
    texto = `Extra: ${r.descripcion}${donde}`
  } else if (tabla === 'agua') {
    texto = `${r.ml} ml`
  } else if (tabla === 'caminatas') {
    texto = `${r.minutos} min en ${r.tipo === 'calle' ? 'la calle' : 'caminadora'}`
  } else {
    const que = r.bloque === 'hanon' ? 'Hanon' : r.pieza || 'Pieza'
    texto = `${que}: ${r.minutos} min`
  }
  return { id: r.id, hora: horaDe(r.fechaHora), texto }
}
