<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRegistroStore } from './stores/registro.js'
import { useJuegoStore } from './stores/juego.js'
import { useDatosStore } from './stores/datos.js'
import { useMedicacionStore } from './stores/medicacion.js'
import { usePesoStore } from './stores/peso.js'
import PanelPeso from './components/PanelPeso.vue'
import { formatearKg } from './utils/peso.js'
import { etiquetaDia } from './utils/fecha.js'
import { formatearRegistro } from './utils/registros.js'
import TarjetaHabito from './components/TarjetaHabito.vue'
import HojaCarga from './components/HojaCarga.vue'
import ListaRegistros from './components/ListaRegistros.vue'
import FormComida from './components/FormComida.vue'
import FormExtra from './components/FormExtra.vue'
import FormAgua from './components/FormAgua.vue'
import FormMinutos from './components/FormMinutos.vue'
import EditorHabitos from './components/EditorHabitos.vue'
import PanelMedicacion from './components/PanelMedicacion.vue'
import TabBar from './components/TabBar.vue'
import PantallaGastos from './components/gastos/PantallaGastos.vue'
import Calendario from './components/Calendario.vue'
import Ajustes from './components/Ajustes.vue'
import Perfil from './components/Perfil.vue'
import BarraNivel from './components/BarraNivel.vue'
import EspacioFondo from './components/EspacioFondo.vue'
import CelebracionHost from './components/CelebracionHost.vue'
import NovedadesHost from './components/NovedadesHost.vue'
import CartelBackup from './components/CartelBackup.vue'

const store = useRegistroStore()
const juego = useJuegoStore()
const respaldo = useDatosStore()
const medicacion = useMedicacionStore()
const peso = usePesoStore()
const abierta = ref(null) // 'comidas' | 'agua' | 'medicacion' | 'peso' | 'editar' | id de un hábito de minutos
const pestana = ref('comida') // dentro de comidas: 'comida' | 'extra'
const vista = ref('hoy') // 'hoy' | 'historial' | 'perfil' | 'gastos' | 'ajustes'
const editando = ref(null) // item de la lista que se está editando

onMounted(async () => {
  await store.iniciar()
  await juego.iniciar()
  await respaldo.iniciar()
  await medicacion.iniciar()
  await peso.iniciar()
})

// La medicación muestra el mismo día que el resto de la pantalla.
watch(() => store.fecha, (f) => medicacion.irAFecha(f))

/** Hábito de minutos que está abierto (null si es otra hoja). */
const habitoAbierto = computed(() => store.habitos.find((h) => h.id === abierta.value) ?? null)
const titulo = computed(() => {
  if (abierta.value === 'comidas') return 'Alimentación'
  if (abierta.value === 'agua') return 'Agua'
  if (abierta.value === 'editar') return 'Mis hábitos'
  if (abierta.value === 'medicacion') return 'Medicación'
  if (abierta.value === 'peso') return 'Peso'
  return habitoAbierto.value?.nombre ?? ''
})

const items = computed(() => {
  const r = store.registros
  if (abierta.value === 'comidas') {
    return [
      ...r.comidas.map((x) => ({ ...formatearRegistro('comidas', x), tabla: 'comidas', registro: x })),
      ...r.extras.map((x) => ({ ...formatearRegistro('extras', x), tabla: 'extras', registro: x }))
    ].sort((a, b) => a.hora.localeCompare(b.hora))
  }
  if (abierta.value === 'agua') return r.agua.map((x) => ({ ...formatearRegistro('agua', x), tabla: 'agua', registro: x }))
  if (!habitoAbierto.value) return []
  return r.minutos.filter((x) => x.habitoId === abierta.value)
    .map((x) => ({ ...formatearRegistro('minutos', x), tabla: 'minutos', registro: x }))
})

/** Alta de un registro nuevo o, si se está editando uno, modificación del existente. */
async function guardar(tabla, datos) {
  if (editando.value) {
    await store.actualizar(tabla, editando.value.id, datos)
    editando.value = null
  } else {
    await store.agregar(tabla, datos)
  }
  await juego.recalcular()
}
function guardarMinutos({ minutos, opcion, fechaHora }) {
  return guardar('minutos', { habitoId: abierta.value, minutos, opcion, fechaHora })
}
/** Después de cambiar los hábitos hay que recalcular el juego sin celebrar. */
function habitosCambiaron() {
  return juego.recalcular({ celebrando: false })
}
function abrir(que) {
  editando.value = null
  pestana.value = 'comida'
  abierta.value = que
}
function cerrar() {
  editando.value = null
  abierta.value = null
}
function editar(item) {
  editando.value = item
  if (item.tabla === 'extras') pestana.value = 'extra'
  else if (item.tabla === 'comidas') pestana.value = 'comida'
}
async function elegirDia(fecha) {
  await store.irAFecha(fecha)
  vista.value = 'hoy'
}
function cambiarVista(v) {
  cerrar()
  vista.value = v
}
async function eliminar(item) {
  if (!window.confirm('¿Eliminar este registro?')) return
  if (editando.value?.tabla === item.tabla && editando.value?.id === item.id) editando.value = null
  await store.eliminar(item.tabla, item.id)
  await juego.recalcular()
}
</script>

<template>
  <div class="shell" :class="{ calmo: !store.efectos }">
  <EspacioFondo :activo="store.efectos" />
  <main class="app">
    <template v-if="vista === 'hoy'">
      <CartelBackup @ir="cambiarVista('ajustes')" />
      <BarraNivel />
      <nav class="dia">
        <button type="button" aria-label="Día anterior" @click="store.cambiarDia(-1)">‹</button>
        <h1>{{ etiquetaDia(store.fecha) }}</h1>
        <button type="button" aria-label="Día siguiente" :disabled="store.esHoy" @click="store.cambiarDia(1)">›</button>
      </nav>

      <section class="tarjetas">
        <TarjetaHabito titulo="Alimentación" :resumen="`${store.progresoComidas.valor} de 4 comidas`"
          :porcentaje="store.progresoComidas.porcentaje" :cumplida="store.progresoComidas.cumplida"
          @abrir="abrir('comidas')" />
        <TarjetaHabito titulo="Agua" :resumen="`${store.progresoAgua.valor} de 2000 ml`"
          :porcentaje="store.progresoAgua.porcentaje" :cumplida="store.progresoAgua.cumplida"
          @abrir="abrir('agua')" />
        <TarjetaHabito v-for="h in store.habitosActivos" :key="h.id" :titulo="h.nombre"
          :resumen="`${store.progresoHabitos[h.id].valor} de ${store.progresoHabitos[h.id].meta} min`"
          :porcentaje="store.progresoHabitos[h.id].porcentaje" :cumplida="store.progresoHabitos[h.id].cumplida"
          @abrir="abrir(h.id)" />
        <TarjetaHabito titulo="Medicación"
          :resumen="medicacion.total ? `${medicacion.tomadas} de ${medicacion.total} tomas` : (medicacion.vigentes.length ? 'Sin tomas hoy' : 'Tocá para cargar tus medicamentos')"
          :porcentaje="medicacion.total ? Math.round((medicacion.tomadas / medicacion.total) * 100) : 0"
          :cumplida="medicacion.total > 0 && medicacion.tomadas === medicacion.total"
          @abrir="abrir('medicacion')" />
        <TarjetaHabito titulo="Peso"
          :resumen="peso.ultimo ? `Último: ${formatearKg(peso.ultimo.kg)}${peso.pesadoHoy ? ' (hoy)' : ''}` : 'Tocá para cargar tu peso'"
          :porcentaje="peso.pesadoHoy ? 100 : 0" :cumplida="peso.pesadoHoy"
          @abrir="abrir('peso')" />
      </section>
      <button type="button" class="editar-habitos" @click="abrir('editar')">Editar hábitos</button>

      <HojaCarga v-if="abierta" :titulo="abierta === 'editar' || abierta === 'medicacion' || abierta === 'peso' ? titulo : `${titulo} · ${etiquetaDia(store.fecha)}`" @cerrar="cerrar">
        <EditorHabitos v-if="abierta === 'editar'" @cambio="habitosCambiaron" />
        <PanelMedicacion v-else-if="abierta === 'medicacion'" />
        <PanelPeso v-else-if="abierta === 'peso'" />
        <p v-else-if="editando" class="edicion">
          Editando un registro.
          <button type="button" @click="editando = null">Cancelar edición</button>
        </p>
        <template v-if="abierta === 'comidas'">
          <div v-if="!editando" class="pestanas">
            <button type="button" :class="{ activa: pestana === 'comida' }" @click="pestana = 'comida'">Comida</button>
            <button type="button" :class="{ activa: pestana === 'extra' }" @click="pestana = 'extra'">Extra</button>
          </div>
          <FormComida v-if="pestana === 'comida'" :key="`${store.fecha}-${editando?.id ?? 'nuevo'}`"
            :fecha-hora-inicial="store.fechaHoraPorDefecto()" :sugerencias="store.sugerencias"
            :registro="editando?.registro ?? null" @guardar="guardar('comidas', $event)" />
          <FormExtra v-else :key="`${store.fecha}-${editando?.id ?? 'nuevo'}`"
            :fecha-hora-inicial="store.fechaHoraPorDefecto()" :sugerencias="store.sugerencias"
            :registro="editando?.registro ?? null" @guardar="guardar('extras', $event)" />
        </template>
        <FormAgua v-else-if="abierta === 'agua'" :key="`${store.fecha}-${editando?.id ?? 'nuevo'}`"
          :vaso-ml="store.vasoMl" :fecha-hora-inicial="store.fechaHoraPorDefecto()"
          :registro="editando?.registro ?? null" @guardar="guardar('agua', $event)" />
        <FormMinutos v-else-if="habitoAbierto" :key="`${abierta}-${store.fecha}-${editando?.id ?? 'nuevo'}`"
          :opciones="habitoAbierto.opciones" etiqueta-opcion="Qué hiciste"
          :fecha-hora-inicial="store.fechaHoraPorDefecto()" :registro="editando?.registro ?? null"
          @guardar="guardarMinutos" />
        <ListaRegistros v-if="abierta !== 'editar' && abierta !== 'medicacion' && abierta !== 'peso'" :items="items" @eliminar="eliminar" @editar="editar" />
      </HojaCarga>
    </template>

    <Calendario v-else-if="vista === 'historial'" @elegir="elegirDia" />
    <Perfil v-else-if="vista === 'perfil'" />
    <PantallaGastos v-else-if="vista === 'gastos'" @volver="cambiarVista('hoy')" />
    <Ajustes v-else />
  </main>
  <TabBar v-if="vista !== 'gastos'" :activa="vista" @cambiar="cambiarVista" />
  <CelebracionHost :efectos="store.efectos" />
  <NovedadesHost :efectos="store.efectos" />
  </div>
</template>

<style>
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, system-ui, sans-serif; color: var(--texto); }
.shell { position: relative; min-height: 100vh; }
.app { position: relative; z-index: 1; padding: calc(env(safe-area-inset-top) + 12px) 16px calc(88px + env(safe-area-inset-bottom)); max-width: 520px; margin: 0 auto; }
.dia { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.dia h1 { margin: 0; font-size: 1.4rem; }
.dia button { border: 0; background: var(--panel); color: inherit; font-size: 1.4rem; width: 44px; height: 44px; border-radius: 12px; }
.dia button:disabled { opacity: .3; }
.tarjetas { display: grid; gap: 12px; }
.editar-habitos { width: 100%; margin-top: 12px; padding: 14px; border-radius: 12px; border: 1px dashed var(--borde); background: none; color: var(--acento-claro); font: inherit; }
.form { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.form label { display: flex; flex-direction: column; gap: 4px; font-size: .9rem; opacity: .95; }
.form input, .form select { font: inherit; font-size: 16px; padding: 12px; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); color: inherit; }
.form button { font: inherit; padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; }
.form button:disabled { opacity: .4; }
.form .grande { padding: 18px; font-size: 1.1rem; }
.edicion { display: flex; justify-content: space-between; align-items: center; background: var(--n1); border-radius: 10px; padding: 8px 12px; margin: 12px 0 0; }
.edicion button { border: 0; background: none; color: var(--acento-claro); font: inherit; }
.pestanas { display: flex; gap: 8px; margin-top: 12px; }
.pestanas button { flex: 1; padding: 10px; border: 0; border-radius: 10px; background: var(--panel); color: inherit; font: inherit; }
.pestanas .activa { background: var(--acento); }
</style>
