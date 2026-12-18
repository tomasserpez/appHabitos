/**
 * Hábitos personalizables. Alimentación y agua son fijos; el resto (por defecto
 * caminata y piano) son hábitos de minutos que el usuario puede renombrar,
 * cambiar de meta, agregar o quitar.
 *
 * Un hábito guarda cuándo empezó (`desde`) y cuándo se quitó (`hasta`), y su
 * meta de minutos por tramos (`metas`), para que cambiar algo hoy no altere el
 * XP ni las rachas de los días ya vividos.
 */

/** Fecha anterior a cualquier registro: los hábitos originales cuentan desde siempre. */
export const FECHA_ORIGEN = '0000-01-01'

/** Máximo permitido de cargas por día que dan XP en un hábito de minutos. */
export const MAX_CARGAS_TOPE = 4

/** Hábitos que no se pueden editar ni quitar. */
export const HABITOS_FIJOS = [
  { id: 'comidas', nombre: 'Alimentación' },
  { id: 'agua', nombre: 'Agua' }
]

/** Hábitos de minutos con los que arranca la app. */
export const HABITOS_POR_DEFECTO = [
  {
    id: 'caminata',
    nombre: 'Caminata',
    metas: [{ desde: FECHA_ORIGEN, minutos: 30 }],
    opciones: ['Caminadora', 'Calle'],
    maxCargas: 1,
    desde: FECHA_ORIGEN,
    hasta: null
  },
  {
    id: 'piano',
    nombre: 'Piano',
    metas: [{ desde: FECHA_ORIGEN, minutos: 30 }],
    opciones: ['Hanon (precalentamiento)', 'Clair de Lune'],
    maxCargas: 2,
    desde: FECHA_ORIGEN,
    hasta: null
  }
]

/**
 * Meta de minutos de un hábito en un día: la del último tramo que ya había empezado.
 * @param {{metas:Array<{desde:string, minutos:number}>}} habito
 * @param {string} fecha AAAA-MM-DD
 * @returns {number}
 */
export function metaEn(habito, fecha) {
  let vigente = habito.metas[0]
  for (const m of habito.metas) if (m.desde <= fecha) vigente = m
  return vigente.minutos
}

/**
 * Indica si el hábito cuenta en un día (ya empezó y todavía no se quitó).
 * @param {{desde:string, hasta:string|null}} habito
 * @param {string} fecha AAAA-MM-DD
 * @returns {boolean}
 */
export function activoEn(habito, fecha) {
  return habito.desde <= fecha && (!habito.hasta || fecha <= habito.hasta)
}

/**
 * Hábitos de minutos que cuentan en un día.
 * @param {Array} habitos
 * @param {string} fecha
 * @returns {Array}
 */
export function activosEn(habitos, fecha) {
  return habitos.filter((h) => activoEn(h, fecha))
}

/**
 * Nombre de cada hábito por id, incluidos los fijos y los que ya se quitaron.
 * @param {Array} habitos
 * @returns {Object<string, string>}
 */
export function nombresDe(habitos) {
  return Object.fromEntries([...HABITOS_FIJOS, ...habitos].map((h) => [h.id, h.nombre]))
}

/**
 * Lista de opciones a partir de un texto separado por comas o saltos de línea.
 * @param {string} texto
 * @returns {string[]}
 */
export function opcionesDeTexto(texto) {
  return [...new Set(String(texto ?? '').split(/[,\n]/).map((o) => o.trim()).filter(Boolean))]
}

/**
 * Valida los datos de un hábito.
 * @param {{nombre:string, minutos:number, maxCargas:number}} datos
 * @returns {string|null} Mensaje de error, o null si está bien.
 */
export function validarHabito({ nombre, minutos, maxCargas }) {
  if (!String(nombre ?? '').trim()) return 'Poné un nombre.'
  if (!(Number(minutos) > 0)) return 'La meta de minutos tiene que ser mayor a 0.'
  const m = Number(maxCargas)
  if (!Number.isInteger(m) || m < 1 || m > MAX_CARGAS_TOPE) {
    return `Las cargas con XP van de 1 a ${MAX_CARGAS_TOPE}.`
  }
  return null
}

/**
 * Id único a partir del nombre (sin tildes ni espacios).
 * @param {string} nombre
 * @param {string[]} existentes Ids ya usados.
 * @returns {string}
 */
export function idDeNombre(nombre, existentes) {
  const base = String(nombre).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'habito'
  const usados = new Set([...existentes, ...HABITOS_FIJOS.map((h) => h.id)])
  let id = base
  for (let i = 2; usados.has(id); i++) id = `${base}-${i}`
  return id
}

/**
 * Agrega un hábito nuevo que cuenta desde `hoy`.
 * @param {Array} habitos
 * @param {{nombre:string, minutos:number, opciones?:string[], maxCargas?:number}} datos
 * @param {string} hoy AAAA-MM-DD
 * @returns {Array} Lista nueva.
 */
export function agregarHabito(habitos, datos, hoy) {
  const habito = {
    id: idDeNombre(datos.nombre, habitos.map((h) => h.id)),
    nombre: datos.nombre.trim(),
    metas: [{ desde: hoy, minutos: Number(datos.minutos) }],
    opciones: datos.opciones ?? [],
    maxCargas: Number(datos.maxCargas ?? 1),
    desde: hoy,
    hasta: null
  }
  return [...habitos, habito]
}

/**
 * Cambia nombre, opciones, cargas o meta de un hábito. Un cambio de meta rige
 * desde `hoy`: los días anteriores conservan la meta que tenían.
 * @param {Array} habitos
 * @param {string} id
 * @param {{nombre?:string, minutos?:number, opciones?:string[], maxCargas?:number}} cambios
 * @param {string} hoy AAAA-MM-DD
 * @returns {Array} Lista nueva.
 */
export function cambiarHabito(habitos, id, cambios, hoy) {
  return habitos.map((h) => {
    if (h.id !== id) return h
    const nuevo = { ...h }
    if (cambios.nombre !== undefined) nuevo.nombre = cambios.nombre.trim()
    if (cambios.opciones !== undefined) nuevo.opciones = cambios.opciones
    if (cambios.maxCargas !== undefined) nuevo.maxCargas = Number(cambios.maxCargas)
    if (cambios.minutos !== undefined && Number(cambios.minutos) !== metaEn(h, hoy)) {
      const previas = h.metas.filter((m) => m.desde < hoy)
      nuevo.metas = [...previas, { desde: hoy, minutos: Number(cambios.minutos) }]
    }
    return nuevo
  })
}

/**
 * Quita un hábito: deja de contar desde hoy y su historial queda intacto. Si
 * empezó hoy y nunca llegó a contar, se elimina de la lista.
 * @param {Array} habitos
 * @param {string} id
 * @param {string} ayer AAAA-MM-DD, último día en que cuenta
 * @returns {Array} Lista nueva.
 */
export function quitarHabito(habitos, id, ayer) {
  return habitos
    .map((h) => (h.id === id ? { ...h, hasta: ayer } : h))
    .filter((h) => !h.hasta || h.hasta >= h.desde)
}
