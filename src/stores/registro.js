import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { crearRepositorio } from '../db/repositorio.js'
import { rangoMes } from '../utils/calendario.js'
import { resumenPorDia } from '../utils/resumen.js'
import {
  aInputLocal, combinarConHoraActual, hoyISO, sumarDias
} from '../utils/fecha.js'
import {
  META, comidasDistintas, progreso, sumar
} from '../utils/metas.js'

const TABLAS = ['comidas', 'extras', 'agua', 'caminatas', 'piano']
const VASO_POR_DEFECTO_ML = 500
const PIEZA_POR_DEFECTO = 'Clair de Lune'

/**
 * Store de registros del día seleccionado, metas y ajustes.
 * Por defecto trabaja con la base real; en tests se puede inyectar otra.
 */
export function crearStoreRegistro(base = db) {
  const repos = Object.fromEntries(TABLAS.map((t) => [t, crearRepositorio(base, t)]))

  return defineStore('registro', () => {
    const fecha = ref(hoyISO())
    const registros = ref(Object.fromEntries(TABLAS.map((t) => [t, []])))
    const sugerencias = ref([])
    const vasoMl = ref(VASO_POR_DEFECTO_ML)
    const piezaActual = ref(PIEZA_POR_DEFECTO)
    const resumenMes = ref({})
    const efectos = ref(true)

    const esHoy = computed(() => fecha.value === hoyISO())
    const progresoComidas = computed(() =>
      progreso(comidasDistintas(registros.value.comidas), META.comidas))
    const progresoAgua = computed(() => progreso(sumar(registros.value.agua, 'ml'), META.aguaMl))
    const progresoCaminata = computed(() =>
      progreso(sumar(registros.value.caminatas, 'minutos'), META.caminataMin))
    const progresoPiano = computed(() => progreso(sumar(registros.value.piano, 'minutos'), META.pianoMin))

    /** Fecha y hora por defecto de una entrada nueva: ahora, en el día seleccionado. */
    function fechaHoraPorDefecto() {
      return esHoy.value ? aInputLocal() : combinarConHoraActual(fecha.value)
    }

    async function cargarConfig() {
      const vaso = await base.config.get('vasoMl')
      const pieza = await base.config.get('piezaActual')
      vasoMl.value = vaso ? vaso.valor : VASO_POR_DEFECTO_ML
      piezaActual.value = pieza ? pieza.valor : PIEZA_POR_DEFECTO
      const fx = await base.config.get('efectos')
      efectos.value = fx ? fx.valor : true
    }

    async function cargarSugerencias() {
      const [comidas, extras] = await Promise.all([repos.comidas.listarTodos(), repos.extras.listarTodos()])
      const cuenta = new Map()
      for (const r of [...comidas, ...extras]) {
        const clave = r.descripcion.trim()
        cuenta.set(clave, (cuenta.get(clave) || 0) + 1)
      }
      sugerencias.value = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).map(([texto]) => texto)
    }

    async function cargar() {
      const listas = await Promise.all(TABLAS.map((t) => repos[t].listarPorFecha(fecha.value)))
      TABLAS.forEach((t, i) => { registros.value[t] = listas[i] })
    }

    async function iniciar() {
      await Promise.all([cargarConfig(), cargarSugerencias(), cargar()])
    }

    async function irAFecha(nueva) {
      fecha.value = nueva
      await cargar()
    }

    function cambiarDia(dias) {
      return irAFecha(sumarDias(fecha.value, dias))
    }

    /** Guarda un registro nuevo y recarga el día mostrado. */
    async function agregar(tabla, datos) {
      await repos[tabla].agregar(datos)
      if (tabla === 'comidas' || tabla === 'extras') await cargarSugerencias()
      await cargar()
    }

    /** Modifica un registro existente (puede cambiar de día si se edita la fecha). */
    async function actualizar(tabla, id, cambios) {
      await repos[tabla].actualizar(id, cambios)
      if (tabla === 'comidas' || tabla === 'extras') await cargarSugerencias()
      await cargar()
    }

    /** Carga el resumen por día de un mes para el calendario. */
    async function cargarResumenMes(anio, mes) {
      const { desde, hasta } = rangoMes(anio, mes)
      const listas = await Promise.all(TABLAS.map((t) => repos[t].listarEntre(desde, hasta)))
      resumenMes.value = resumenPorDia(Object.fromEntries(TABLAS.map((t, i) => [t, listas[i]])))
    }

    async function eliminar(tabla, id) {
      await repos[tabla].eliminar(id)
      await cargar()
    }

    async function guardarConfig(clave, valor) {
      await base.config.put({ clave, valor })
      await cargarConfig()
    }

    return {
      fecha, registros, sugerencias, vasoMl, piezaActual, resumenMes, efectos, esHoy,
      progresoComidas, progresoAgua, progresoCaminata, progresoPiano,
      fechaHoraPorDefecto, iniciar, cargar, irAFecha, cambiarDia, agregar, actualizar, eliminar, cargarResumenMes, guardarConfig
    }
  })
}

/** Store usado por la app. */
export const useRegistroStore = crearStoreRegistro()
