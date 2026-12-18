<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import GastosHoy from './GastosHoy.vue'
import CargarGasto from './CargarGasto.vue'
import GastosDatos from './GastosDatos.vue'
import MiMes from './MiMes.vue'
import Fijos from './Fijos.vue'
import Tarjetas from './Tarjetas.vue'
import Simular from './Simular.vue'
import Deuda from './Deuda.vue'

defineEmits(['volver'])
const gastos = useGastosStore()

/** Secciones del menú interno. */
const TODAS = [
  { id: 'hoy', texto: 'Hoy' },
  { id: 'cargar', texto: 'Cargar' },
  { id: 'mes', texto: 'Mi mes' },
  { id: 'fijos', texto: 'Fijos' },
  { id: 'tarjetas', texto: 'Tarjetas' },
  { id: 'simular', texto: 'Simular' },
  { id: 'deuda', texto: 'Deuda' },
  { id: 'datos', texto: 'Datos' }
]
const seccion = ref('hoy')
/** Simular y Deuda solo aparecen con un Excel cargado. */
const SECCIONES = computed(() => TODAS.filter((s) => gastos.avanzado || !['simular', 'deuda'].includes(s.id)))
const menu = ref(null)
const atajo = ref(null) // datos para precargar el formulario de Cargar

function usarAtajo(a) {
  atajo.value = a
  seccion.value = 'cargar'
}
function cargado() {
  atajo.value = null
  seccion.value = 'hoy'
}

// Con el menú en varias pantallas, deja a la vista la sección activa.
watch(seccion, async () => {
  await nextTick()
  menu.value?.querySelector('.activa')?.scrollIntoView?.({ inline: 'center', block: 'nearest' })
})

onMounted(() => { if (!gastos.listo) gastos.iniciar() })
</script>

<template>
  <section class="gastos">
    <header class="cabecera">
      <button type="button" class="volver" @click="$emit('volver')">‹ Hábitos</button>
      <h1>Gastos</h1>
    </header>
    <nav ref="menu" class="menu" aria-label="Menú de gastos">
      <button v-for="s in SECCIONES" :key="s.id" type="button" :class="{ activa: seccion === s.id }"
        :aria-current="seccion === s.id ? 'page' : undefined" @click="seccion = s.id">{{ s.texto }}</button>
    </nav>
    <p v-if="!gastos.listo" class="vacio">Cargando…</p>
    <template v-else>
      <GastosHoy v-if="seccion === 'hoy'" @atajo="usarAtajo" @cargar="seccion = 'cargar'" @datos="seccion = 'datos'" />
      <CargarGasto v-else-if="seccion === 'cargar'" :atajo="atajo" @listo="cargado" />
      <MiMes v-else-if="seccion === 'mes'" />
      <Fijos v-else-if="seccion === 'fijos'" />
      <Tarjetas v-else-if="seccion === 'tarjetas'" />
      <Simular v-else-if="seccion === 'simular' && gastos.avanzado" />
      <Deuda v-else-if="seccion === 'deuda' && gastos.avanzado" />
      <GastosDatos v-else />
    </template>
  </section>
</template>

<style scoped>
.cabecera { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.cabecera h1 { margin: 0; font-size: 1.4rem; }
.volver { border: 1px solid var(--borde); background: var(--panel); color: var(--acento-claro); font: inherit; padding: 8px 12px; border-radius: 12px; min-height: 40px; }
.menu { display: flex; gap: 8px; overflow-x: auto; margin-bottom: 16px; padding-bottom: 4px; }
.menu button { flex: 0 0 auto; padding: 10px 16px; border: 0; border-radius: 999px; background: var(--panel); color: inherit; font: inherit; }
.menu button.activa { background: var(--acento); font-weight: 600; }
.vacio { opacity: .7; text-align: center; }
</style>
