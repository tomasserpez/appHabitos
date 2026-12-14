import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { crearBackup, leerBackup, restaurarBackup } from '../export/backup.js'
import { entregarArchivo } from '../export/compartir.js'
import { DIAS_RECORDATORIO, evaluarRecordatorio } from '../export/recordatorio.js'
import { hoyISO } from '../utils/fecha.js'

const TABLAS_CON_FECHA = ['comidas', 'extras', 'agua', 'caminatas', 'piano']

/**
 * Store de backup y recordatorio. Por defecto usa la base real; en tests se
 * puede inyectar otra.
 */
export function crearStoreDatos(base = db) {
  return defineStore('datos', () => {
    const ultimoBackup = ref(null)
    const recordatorioDias = ref(DIAS_RECORDATORIO)
    const descartadoHasta = ref(null)
    const primerRegistro = ref(null)

    const recordatorio = computed(() => evaluarRecordatorio({
      ultimoBackup: ultimoBackup.value,
      primerRegistro: primerRegistro.value,
      hoy: hoyISO(),
      dias: recordatorioDias.value,
      descartadoHasta: descartadoHasta.value
    }))

    async function leerConfig(clave) {
      return (await base.config.get(clave))?.valor ?? null
    }

    /** Carga el estado del backup y busca el primer registro. */
    async function iniciar() {
      ultimoBackup.value = await leerConfig('ultimoBackup')
      recordatorioDias.value = (await leerConfig('recordatorioDias')) ?? DIAS_RECORDATORIO
      descartadoHasta.value = await leerConfig('recordatorioDescartado')
      const primeros = await Promise.all(TABLAS_CON_FECHA.map((t) => base[t].orderBy('fecha').first()))
      const fechas = primeros.filter(Boolean).map((r) => r.fecha).sort()
      primerRegistro.value = fechas[0] ?? null
    }

    /**
     * Crea el backup y lo entrega con la hoja de compartir o como descarga.
     * El último backup solo se anota si el archivo se entregó.
     * @returns {Promise<'compartido'|'cancelado'|'descargado'>}
     */
    async function hacerBackup() {
      const hoy = hoyISO()
      const backup = await crearBackup(base)
      const resultado = await entregarArchivo(`appHabitos_backup_${hoy}.json`, JSON.stringify(backup), 'application/json')
      if (resultado !== 'cancelado') {
        await base.config.put({ clave: 'ultimoBackup', valor: hoy })
        ultimoBackup.value = hoy
      }
      return resultado
    }

    /**
     * Restaura el contenido de un archivo de backup.
     * @param {object} backup Resultado de `leerBackup`.
     * @param {'reemplazar'|'combinar'} modo
     */
    function restaurar(backup, modo) {
      return restaurarBackup(base, backup, modo).then(async (r) => { await iniciar(); return r })
    }

    async function descartarRecordatorio() {
      const hoy = hoyISO()
      await base.config.put({ clave: 'recordatorioDescartado', valor: hoy })
      descartadoHasta.value = hoy
    }

    async function guardarRecordatorioDias(dias) {
      await base.config.put({ clave: 'recordatorioDias', valor: dias })
      recordatorioDias.value = dias
    }

    return {
      ultimoBackup, recordatorioDias, primerRegistro, recordatorio,
      iniciar, hacerBackup, restaurar, descartarRecordatorio, guardarRecordatorioDias, leerBackup
    }
  })
}

/** Store usado por la app. */
export const useDatosStore = crearStoreDatos()
