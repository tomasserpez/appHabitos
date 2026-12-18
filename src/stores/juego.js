import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { simular } from '../game/simulador.js'
import { HABITOS_POR_DEFECTO, nombresDe } from '../utils/habitos.js'
import { hoyISO, sumarDias } from '../utils/fecha.js'
import { resumenPorDia } from '../utils/resumen.js'

const TABLAS = ['comidas', 'extras', 'agua', 'minutos']

/**
 * Store del juego: calcula XP, nivel, rachas y tokens a partir de todos los
 * registros, y mantiene las celebraciones y novedades pendientes de mostrar.
 * Por defecto usa la base real; en tests se puede inyectar otra.
 */
export function crearStoreJuego(base = db) {
  return defineStore('juego', () => {
    const estado = ref(simular({ resumen: {}, hoy: hoyISO() }))
    const canjes = ref([])
    const celebraciones = ref([])
    const novedades = ref({ escudos: [], perdidas: [] })
    const vistoHasta = ref(null)
    const habitos = ref(HABITOS_POR_DEFECTO)
    /** Nombre de cada hábito por id (incluye los que ya se quitaron). */
    const nombres = computed(() => nombresDe(habitos.value))
    let resumen = {}

    async function leer() {
      const listas = await Promise.all(TABLAS.map((t) => base[t].toArray()))
      habitos.value = (await base.config.get('habitos'))?.valor ?? HABITOS_POR_DEFECTO
      resumen = resumenPorDia(Object.fromEntries(TABLAS.map((t, i) => [t, listas[i]])), habitos.value)
      canjes.value = await base.canjes.toArray()
    }

    function calcular() {
      return simular({ resumen, canjes: canjes.value, hoy: hoyISO(), habitos: habitos.value })
    }

    /** Compara el estado anterior con el nuevo y encola las celebraciones. */
    function celebrar(antes, ahora) {
      const nuevas = []
      if (ahora.xp > antes.xp) nuevas.push({ tipo: 'xp', cantidad: ahora.xp - antes.xp })
      for (const h of Object.keys(ahora.metasHoy)) {
        if (ahora.metasHoy[h] && !antes.metasHoy[h]) nuevas.push({ tipo: 'meta', habito: h })
      }
      if (ahora.categoriaIdx > antes.categoriaIdx) nuevas.push({ tipo: 'categoria', categoria: ahora.categoria })
      else if (ahora.resets > antes.resets) nuevas.push({ tipo: 'reset', resets: ahora.resets })
      else if (ahora.nivel > antes.nivel) nuevas.push({ tipo: 'nivel', nivel: ahora.nivel })
      celebraciones.value.push(...nuevas)
    }

    /** Vuelve a leer los registros y recalcula; celebra lo que haya cambiado. */
    async function recalcular({ celebrando = true } = {}) {
      await leer()
      const antes = estado.value
      estado.value = calcular()
      if (celebrando) celebrar(antes, estado.value)
    }

    function pendientes() {
      const desde = vistoHasta.value
      return {
        escudos: estado.value.escudos.filter((e) => e.fecha > desde),
        perdidas: estado.value.perdidas.filter((p) => p.fecha > desde)
      }
    }

    /** Carga el estado inicial y detecta qué pasó desde la última vez que se abrió la app. */
    async function iniciar() {
      await recalcular({ celebrando: false })
      const fila = await base.config.get('vistoHasta')
      const ayer = sumarDias(hoyISO(), -1)
      if (!fila) {
        // Primera vez: no se muestra el pasado, se empieza desde ayer.
        await base.config.put({ clave: 'vistoHasta', valor: ayer })
        vistoHasta.value = ayer
      } else {
        vistoHasta.value = fila.valor
      }
      novedades.value = pendientes()
      // Si pasaron días sin novedades, se avanza en silencio.
      const { escudos, perdidas } = novedades.value
      if (escudos.length === 0 && perdidas.length === 0 && vistoHasta.value < ayer) await marcarVisto()
    }

    /** Marca como vistas las novedades hasta ayer. */
    async function marcarVisto() {
      const ayer = sumarDias(hoyISO(), -1)
      await base.config.put({ clave: 'vistoHasta', valor: ayer })
      vistoHasta.value = ayer
      novedades.value = { escudos: [], perdidas: [] }
    }

    /** Rechaza un escudo automático: la racha se pierde. */
    async function rechazarEscudo(fecha, categoria) {
      await base.canjes.add({ tipo: 'rechazoEscudo', fecha, categoria })
      await recalcular({ celebrando: false })
      novedades.value = pendientes()
    }

    /**
     * Gasta tokens en un premio para un día.
     * @param {'evento'|'diaLibre'} tipo
     * @param {string} fecha AAAA-MM-DD, hoy o anterior.
     * @returns {Promise<{ok:boolean, motivo?:string}>}
     */
    async function canjear(tipo, fecha) {
      if (fecha > hoyISO()) return { ok: false, motivo: 'No se puede usar en un día futuro.' }
      if (canjes.value.some((c) => c.tipo === tipo && c.fecha === fecha)) {
        return { ok: false, motivo: 'Ya usaste este premio en ese día.' }
      }
      const id = await base.canjes.add({ tipo, fecha })
      await recalcular({ celebrando: false })
      if (estado.value.canjesInvalidos.some((c) => c.tipo === tipo && c.fecha === fecha)) {
        await base.canjes.delete(id)
        await recalcular({ celebrando: false })
        return {
          ok: false,
          motivo: tipo === 'evento'
            ? 'No alcanzan los tokens o todavía estás en el descanso de 7 días.'
            : 'No alcanzan los tokens.'
        }
      }
      return { ok: true }
    }

    /** Quita un premio usado; los tokens vuelven porque todo se recalcula. */
    async function quitarCanje(id) {
      await base.canjes.delete(id)
      await recalcular({ celebrando: false })
    }

    /** Saca la primera celebración de la cola. */
    function siguienteCelebracion() {
      return celebraciones.value.shift()
    }

    return {
      estado, canjes, nombres, habitos, celebraciones, novedades, vistoHasta,
      recalcular, iniciar, marcarVisto, rechazarEscudo, canjear, quitarCanje, siguienteCelebracion
    }
  })
}

/** Store usado por la app. */
export const useJuegoStore = crearStoreJuego()
