import { jsPDF } from 'jspdf'
import { COMIDAS } from '../utils/metas.js'
import { etiquetaLarga } from '../utils/fecha.js'
import { formatearDiferencia, formatearKg } from '../utils/peso.js'

const MARGEN = 15
const ANCHO_TEXTO = 180
const ALTO_LINEA = 5.5
const LIMITE_Y = 282

const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * Genera el PDF de alimentación, un bloque por día.
 * Si se pasan `pesos`, suma al final una sección "Peso".
 * @param {{dias:Array, desde:string, hasta:string, pesos?:Array}} p Datos de `armarDias` y, opcional, de `leerPesos`.
 * @returns {ArrayBuffer} Contenido del PDF.
 */
export function generarPdf({ dias, desde, hasta, pesos = null }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  let y = MARGEN

  const hacerLugar = (alto) => {
    if (y + alto > LIMITE_Y) {
      doc.addPage()
      y = MARGEN
    }
  }
  const linea = (texto, { negrita = false, tamano = 10, sangria = 0, gris = false } = {}) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal')
    doc.setFontSize(tamano)
    doc.setTextColor(gris ? 120 : 20)
    const partes = doc.splitTextToSize(texto, ANCHO_TEXTO - sangria)
    hacerLugar(partes.length * ALTO_LINEA)
    doc.text(partes, MARGEN + sangria, y)
    y += partes.length * ALTO_LINEA
  }

  linea('Registro de alimentación', { negrita: true, tamano: 18 })
  linea(`Del ${desde} al ${hasta}`, { tamano: 11, gris: true })
  y += 4

  for (const dia of dias) {
    hacerLugar(ALTO_LINEA * 7)
    doc.setDrawColor(200)
    doc.line(MARGEN, y - 3, MARGEN + ANCHO_TEXTO, y - 3)
    linea(mayuscula(etiquetaLarga(dia.fecha)), { negrita: true, tamano: 12 })
    for (const tipo of COMIDAS) {
      const items = dia.comidas[tipo]
      if (items.length === 0) {
        linea(`${mayuscula(tipo)}: sin registro`, { sangria: 3, gris: true })
      } else {
        for (const it of items) linea(`${mayuscula(tipo)} (${it.hora}): ${it.descripcion}`, { sangria: 3 })
      }
    }
    for (const ex of dia.extras) {
      const donde = ex.comida ? ` - ${ex.comida}` : ''
      linea(`Extra (${ex.hora}${donde}): ${ex.descripcion}`, { sangria: 3, negrita: true })
    }
    y += 3
  }

  if (pesos) {
    hacerLugar(ALTO_LINEA * 4)
    doc.setDrawColor(200)
    doc.line(MARGEN, y - 3, MARGEN + ANCHO_TEXTO, y - 3)
    linea('Peso', { negrita: true, tamano: 14 })
    if (pesos.length === 0) linea('Sin pesajes en este rango', { sangria: 3, gris: true })
    for (const p of pesos) {
      const dif = formatearDiferencia(p.diferencia)
      linea(`${p.fecha} ${p.hora}: ${formatearKg(p.kg)}${dif ? ` (${dif})` : ''}`, { sangria: 3 })
    }
  }

  return doc.output('arraybuffer')
}
