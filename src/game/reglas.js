/**
 * Reglas del juego (XP, niveles, categorías, tokens). Los valores los definió
 * el usuario; ver docs/PLAN.md. Todo se mantiene en un solo lugar para poder
 * balancearlo sin tocar la lógica.
 */

/** Hábitos que tienen meta diaria y racha propia. */
export const HABITOS = ['comidas', 'agua', 'caminata', 'piano']

export const NOMBRES_HABITO = {
  comidas: 'Alimentación',
  agua: 'Agua',
  caminata: 'Caminata',
  piano: 'Piano'
}

export const XP = {
  carga: 100,
  hito: 500,
  rachaBase: 100,
  rachaPaso: 25,
  rachaTope: 300,
  extra: 200
}

/** Máximo de cargas por día que dan XP, para evitar farmear. */
export const MAX_CARGAS = { comidas: 4, agua: 4, caminata: 1, piano: 2 }

export const XP_POR_NIVEL = 1000
export const NIVELES_POR_CICLO = 100
export const XP_POR_CICLO = XP_POR_NIVEL * NIVELES_POR_CICLO
export const RESETS_POR_CATEGORIA = 5
export const BONUS_POR_CATEGORIA = 0.05
export const CATEGORIAS = ['Hierro', 'Cobre', 'Bronce', 'Plata', 'Oro', 'Diamante', 'Esmeralda', 'Rubí']

export const TOKENS = { diaPerfecto: 1, semanaPerfecta: 3, reset: 5 }
export const COSTO = { evento: 3, escudo: 4, diaLibre: 7 }
export const DESCANSO_EVENTO_DIAS = 7

/**
 * Posición en el juego según el XP total acumulado.
 * @param {number} xp XP total.
 * @returns {{resets:number, nivel:number, xpEnNivel:number, categoriaIdx:number, categoria:string, bonus:number}}
 */
export function posicion(xp) {
  const resets = Math.floor(xp / XP_POR_CICLO)
  const enCiclo = xp % XP_POR_CICLO
  const categoriaIdx = Math.min(Math.floor(resets / RESETS_POR_CATEGORIA), CATEGORIAS.length - 1)
  return {
    resets,
    nivel: Math.floor(enCiclo / XP_POR_NIVEL) + 1,
    xpEnNivel: enCiclo % XP_POR_NIVEL,
    categoriaIdx,
    categoria: CATEGORIAS[categoriaIdx],
    bonus: categoriaIdx * BONUS_POR_CATEGORIA
  }
}

/**
 * XP de racha que se suma el día n de una racha: 100, 125, 150... hasta 300.
 * @param {number} dias Día de la racha (1 = primer día).
 * @returns {number}
 */
export function xpRacha(dias) {
  return Math.min(XP.rachaBase + XP.rachaPaso * (dias - 1), XP.rachaTope)
}

/** Color de cada categoría de nivel (mismo orden que CATEGORIAS). */
export const COLORES_CATEGORIA = [
  '#9aa3b5', '#e08a4a', '#cd7f32', '#d6dcec', '#ffd24a', '#7be8ff', '#3ddc97', '#ff4d6d'
]
