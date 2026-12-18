import writeExcelFile from 'write-excel-file/universal-single-thread'
import { COMIDAS } from '../utils/metas.js'
import { formatearDiferencia } from '../utils/peso.js'

const NEGRITA = { fontWeight: 'bold' }
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * Genera el Excel de alimentación con dos hojas: "Por día" y "Registros".
 * Si se pasan `pesos`, suma una tercera hoja "Peso".
 * @param {{dias:Array, registros:Array, pesos?:Array}} p Datos de `armarDias`, `armarRegistros` y, opcional, `leerPesos`.
 * @returns {Promise<ArrayBuffer>} Contenido del archivo .xlsx.
 */
export function generarExcel({ dias, registros, pesos = null }) {
  const porDia = [
    ['Fecha', ...COMIDAS.map(mayuscula), 'Extras'].map((value) => ({ value, ...NEGRITA })),
    ...dias.map((d) => [
      d.fecha,
      ...COMIDAS.map((t) => d.comidas[t].map((i) => `${i.hora} ${i.descripcion}`).join('; ') || null),
      d.extras.map((e) => `${e.hora} ${e.descripcion}${e.comida ? ` (${e.comida})` : ''}`).join('; ') || null
    ])
  ]
  const todos = [
    ['Fecha', 'Hora', 'Tipo', 'Comida', 'Descripción'].map((value) => ({ value, ...NEGRITA })),
    ...registros.map((r) => [r.fecha, r.hora, r.tipo, r.comida ? mayuscula(r.comida) : null, r.descripcion])
  ]
  const hojas = [
    { sheet: 'Por día', data: porDia, columns: [{ width: 12 }, { width: 30 }, { width: 30 }, { width: 30 }, { width: 30 }, { width: 36 }], stickyRowsCount: 1 },
    { sheet: 'Registros', data: todos, columns: [{ width: 12 }, { width: 8 }, { width: 10 }, { width: 12 }, { width: 50 }], stickyRowsCount: 1 }
  ]
  if (pesos) {
    const filasPeso = [
      ['Fecha', 'Hora', 'Peso (kg)', 'Diferencia'].map((value) => ({ value, ...NEGRITA })),
      ...pesos.map((p) => [p.fecha, p.hora, { value: p.kg, format: '0.0' }, formatearDiferencia(p.diferencia) || null])
    ]
    hojas.push({ sheet: 'Peso', data: filasPeso, columns: [{ width: 12 }, { width: 8 }, { width: 12 }, { width: 14 }], stickyRowsCount: 1 })
  }
  return writeExcelFile(hojas).toArrayBuffer()
}
