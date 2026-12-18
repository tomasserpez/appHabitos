import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { crearRepositorio } from '../db/repositorio.js'
import { aInputLocal, combinarConHoraActual, hoyISO, sumarDias } from '../utils/fecha.js'
import {
  armarAgenda, cambiarMedicamento, medicamentoActivoEn, nuevoMedicamento, tomasPrevistas
} from '../utils/medicacion.js'

/**
 * Store de medicación: qué medicamentos se toman, cuándo, y las tomas
 * registradas con la hora real. No suma XP ni entra en rachas.
 * Por defecto usa la base real; en tests se puede inyectar otra.
 */
export function crearStoreMedicacion(base = db) {
  const repoTomas = crearRepositorio(base, 'tomas')

  return defineStore('medicacion', () => {
    const fecha = ref(hoyISO())
    const medicamentos = ref([])
    const tomas = ref([])

    /** Medicamentos que siguen en uso hoy. */
    const vigentes = computed(() => medicamentos.value.filter((m) => medicamentoActivoEn(m, hoyISO())))
    const armado = computed(() => armarAgenda(tomasPrevistas(medicamentos.value, fecha.value), tomas.value, medicamentos.value))
    const agenda = computed(() => armado.value.agenda)
    const otras = computed(() => armado.value.otras)
    const tomadas = computed(() => armado.value.tomadas)
    const total = computed(() => armado.value.total)

    async function cargarTomas() {
      tomas.value = await repoTomas.listarPorFecha(fecha.value)
    }
    async function cargarMedicamentos() {
      medicamentos.value = await base.medicamentos.toArray()
    }

    async function iniciar() {
      await Promise.all([cargarMedicamentos(), cargarTomas()])
    }

    /** Cambia el día mostrado. */
    async function irAFecha(nueva) {
      fecha.value = nueva
      await cargarTomas()
    }

    /** Fecha y hora por defecto de una toma: ahora, en el día mostrado. */
    function fechaHoraPorDefecto() {
      return fecha.value === hoyISO() ? aInputLocal() : combinarConHoraActual(fecha.value)
    }

    /**
     * Marca una toma prevista como tomada.
     * @param {{medicamentoId:number, horario:string}} prevista
     * @param {string} [fechaHora] AAAA-MM-DDTHH:mm; por defecto, ahora.
     */
    async function marcarTomada(prevista, fechaHora = fechaHoraPorDefecto()) {
      await repoTomas.agregar({ medicamentoId: prevista.medicamentoId, horario: prevista.horario, fechaHora })
      await cargarTomas()
    }

    /** Corrige la hora real de una toma (puede cambiar de día). */
    async function cambiarHora(id, fechaHora) {
      await repoTomas.actualizar(id, { fechaHora })
      await cargarTomas()
    }

    /** Deshace una toma marcada. */
    async function desmarcar(id) {
      await repoTomas.eliminar(id)
      await cargarTomas()
    }

    /** Agrega un medicamento que cuenta desde hoy. */
    async function agregarMedicamento(datos) {
      await base.medicamentos.add(nuevoMedicamento(datos, hoyISO()))
      await cargarMedicamentos()
    }

    /** Cambia un medicamento; un cambio de horarios o días rige desde hoy. */
    async function editarMedicamento(id, datos) {
      const actual = medicamentos.value.find((m) => m.id === id)
      await base.medicamentos.put(JSON.parse(JSON.stringify(cambiarMedicamento(actual, datos, hoyISO()))))
      await cargarMedicamentos()
    }

    /** Quita un medicamento: deja de pedirse desde hoy y las tomas ya registradas se conservan. */
    async function quitarMedicamento(id) {
      const actual = medicamentos.value.find((m) => m.id === id)
      const ayer = sumarDias(hoyISO(), -1)
      if (ayer < actual.desde) await base.medicamentos.delete(id)
      else await base.medicamentos.update(id, { hasta: ayer })
      await cargarMedicamentos()
    }

    return {
      fecha, medicamentos, tomas, vigentes, agenda, otras, tomadas, total,
      iniciar, irAFecha, fechaHoraPorDefecto, marcarTomada, cambiarHora, desmarcar,
      agregarMedicamento, editarMedicamento, quitarMedicamento
    }
  })
}

/** Store usado por la app. */
export const useMedicacionStore = crearStoreMedicacion()
