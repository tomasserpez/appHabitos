import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import {
  TABLAS_GASTOS, borrarTodo, dbEnBlanco, dbGastos, guardarTablas, hayDatos, leerTodo
} from '../gastos/basedatos.js'
import { aplicarCambio, armarEstado, mesDe } from '../gastos/logica.js'
import { esAvanzado } from '../gastos/modo.js'
import { hoyISO } from '../utils/fecha.js'

const clonar = (x) => JSON.parse(JSON.stringify(x))

/**
 * Store del gestor de gastos. Guarda las tablas en una base aparte y calcula
 * todo lo que muestra la pestaña Gastos con las funciones de `gastos/logica.js`.
 * Si no hay datos, arranca "en blanco". Por defecto usa la base real; en tests
 * se puede inyectar otra.
 */
export function crearStoreGastos(base = dbGastos) {
  return defineStore('gastos', () => {
    // shallowRef: IndexedDB no puede clonar proxies reactivos y los datos se reemplazan enteros.
    const db = shallowRef(dbEnBlanco(hoyISO()))
    const estado = shallowRef(null)
    const mes = ref('')
    const listo = ref(false)
    const errorCalculo = ref('')
    /** ¿Están habilitadas las funciones de deuda (Simular, Deuda, arrastres)? Solo con un Excel cargado. */
    const avanzado = computed(() => esAvanzado(db.value))

    /** Vuelve a calcular lo que muestra la pantalla. */
    function recalcular() {
      try {
        estado.value = armarEstado(db.value, mes.value, hoyISO())
        errorCalculo.value = ''
      } catch (e) {
        estado.value = null
        errorCalculo.value = e.message
      }
    }

    /** Lee la base; si todavía no se usó, la deja en blanco. */
    async function iniciar() {
      const leido = await leerTodo(base)
      if (hayDatos(leido)) {
        db.value = leido
      } else {
        db.value = dbEnBlanco(hoyISO())
        await guardarTablas(base, db.value)
      }
      recalcular()
      mes.value = estado.value?.mes ?? mesDe(hoyISO())
      listo.value = true
    }

    /** Cambia el mes que se está mirando (AAAA-MM). */
    function irAMes(nuevo) {
      mes.value = nuevo
      recalcular()
    }

    /**
     * Aplica un cambio (agregar, borrar, tipoCambio...) y lo guarda.
     * @param {string} accion Ver `aplicarCambio` en `gastos/logica.js`.
     * @param {object} datos
     * @throws {Error} Con un mensaje para mostrar si los datos no son válidos.
     */
    async function cambiar(accion, datos) {
      const copia = clonar(db.value)
      const tablas = aplicarCambio(copia, accion, datos)
      await guardarTablas(base, copia, tablas)
      db.value = copia
      recalcular()
    }

    /** Reemplaza todos los datos (Excel o backup) y vuelve al mes actual. */
    async function reemplazar(nuevo) {
      const completo = Object.fromEntries(TABLAS_GASTOS.map((t) => [t, nuevo[t] ?? []]))
      await guardarTablas(base, completo)
      db.value = completo
      mes.value = ''
      recalcular()
      mes.value = estado.value?.mes ?? mesDe(hoyISO())
    }

    /** Borra todo lo de gastos de este teléfono y vuelve al gestor en blanco. */
    async function vaciar() {
      await borrarTodo(base)
      await reemplazar(dbEnBlanco(hoyISO()))
    }

    return { db, estado, mes, listo, errorCalculo, avanzado, iniciar, irAMes, cambiar, reemplazar, vaciar }
  })
}

/** Store usado por la app. */
export const useGastosStore = crearStoreGastos()
