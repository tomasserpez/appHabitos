import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { crearRepositorio } from '../db/repositorio.js'
import { aInputLocal, hoyISO } from '../utils/fecha.js'
import { armarHistorialPeso, leerPeso } from '../utils/peso.js'

/**
 * Store del registro de peso: pesajes con fecha y hora, en kilos con un decimal.
 * Solo registro: no suma XP ni entra en rachas. Por defecto usa la base real;
 * en tests se puede inyectar otra.
 */
export function crearStorePeso(base = db) {
  const repo = crearRepositorio(base, 'pesos')

  return defineStore('peso', () => {
    const pesos = ref([])

    /** Pesajes del más nuevo al más viejo, con la diferencia respecto del anterior. */
    const historial = computed(() => armarHistorialPeso(pesos.value))
    /** Último pesaje, o null si todavía no hay ninguno. */
    const ultimo = computed(() => historial.value[0] ?? null)
    /** ¿Ya se cargó un peso hoy? */
    const pesadoHoy = computed(() => !!ultimo.value && ultimo.value.fecha === hoyISO())

    async function iniciar() {
      pesos.value = await repo.listarTodos()
    }

    /** Fecha y hora por defecto de un pesaje: ahora. */
    function fechaHoraPorDefecto() {
      return aInputLocal()
    }

    /**
     * Agrega un pesaje.
     * @param {string|number} kg Peso en kilos ("78,4" o 78.4).
     * @param {string} [fechaHora] AAAA-MM-DDTHH:mm; por defecto, ahora.
     * @throws {Error} Si el peso no es válido.
     */
    async function agregar(kg, fechaHora = fechaHoraPorDefecto()) {
      const valor = leerPeso(kg)
      if (valor === null) throw new Error('Ingresá un peso válido, por ejemplo 78,4.')
      await repo.agregar({ kg: valor, fechaHora })
      await iniciar()
    }

    /** Corrige un pesaje (peso y/o fecha y hora). */
    async function cambiar(id, { kg, fechaHora }) {
      const valor = leerPeso(kg)
      if (valor === null) throw new Error('Ingresá un peso válido, por ejemplo 78,4.')
      await repo.actualizar(id, { kg: valor, fechaHora })
      await iniciar()
    }

    /** Elimina un pesaje. */
    async function eliminar(id) {
      await repo.eliminar(id)
      await iniciar()
    }

    return { pesos, historial, ultimo, pesadoHoy, iniciar, fechaHoraPorDefecto, agregar, cambiar, eliminar }
  })
}

/** Store usado por la app. */
export const usePesoStore = crearStorePeso()
