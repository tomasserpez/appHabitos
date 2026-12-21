<script setup>
import { onMounted, ref, watch } from 'vue'
import '../../styles/gastos.css'
import { useGastosStore } from '../../stores/gastos.js'
import BarraGastos from './BarraGastos.vue'
import GastosHoy from './GastosHoy.vue'
import CargarGasto from './CargarGasto.vue'
import MiMes from './MiMes.vue'
import Deuda from './Deuda.vue'
import GastosMas from './GastosMas.vue'

defineEmits(['volver'])
const gastos = useGastosStore()

/** Sección activa: 'hoy' | 'cargar' | 'mes' | 'deuda' | 'mas'. */
const seccion = ref('hoy')
const masSub = ref('fijos') // subsección abierta dentro de Más
const atajo = ref(null) // datos para precargar el formulario de Cargar

function usarAtajo(a) {
  atajo.value = a
  seccion.value = 'cargar'
}
function cargado() {
  atajo.value = null
  seccion.value = 'hoy'
}
// Sin Excel no hay Deuda: si se estaba ahí (por ejemplo al borrar todo), se vuelve a Hoy.
watch(() => gastos.avanzado, (a) => { if (!a && seccion.value === 'deuda') seccion.value = 'hoy' })

onMounted(() => { if (!gastos.listo) gastos.iniciar() })
</script>

<template>
  <section class="gastos">
    <p v-if="!gastos.listo" class="vacio">Cargando…</p>
    <template v-else>
      <GastosHoy v-if="seccion === 'hoy'" @atajo="usarAtajo" @cargar="seccion = 'cargar'" @mas="masSub = $event; seccion = 'mas'" />
      <CargarGasto v-else-if="seccion === 'cargar'" :atajo="atajo" @listo="cargado" />
      <MiMes v-else-if="seccion === 'mes'" />
      <Deuda v-else-if="seccion === 'deuda' && gastos.avanzado" />
      <GastosMas v-else v-model:sub="masSub" @volver="$emit('volver')" />
    </template>
    <BarraGastos :activa="seccion" :con-deuda="gastos.avanzado" @cambiar="seccion = $event" />
  </section>
</template>
