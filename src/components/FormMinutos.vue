<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { formatoCronometro, segundosAMinutos } from '../utils/cronometro.js'

const props = defineProps({
  /** Opciones de texto del hábito (por ejemplo "Calle"); si no hay, no se muestra el selector. */
  opciones: { type: Array, default: () => [] },
  etiquetaOpcion: { type: String, default: 'Tipo' },
  fechaHoraInicial: { type: String, required: true },
  /** Registro a editar; si no viene, el formulario es de alta. */
  registro: { type: Object, default: null }
})
const emit = defineEmits(['guardar'])

const ATAJOS = [10, 15, 30]
const opcion = ref(props.registro?.opcion ?? props.opciones[0] ?? null)
// Si se edita un registro con una opción que ya no existe en el hábito, se sigue mostrando.
const lista = computed(() => (opcion.value && !props.opciones.includes(opcion.value)
  ? [opcion.value, ...props.opciones]
  : props.opciones))
const minutos = ref(props.registro?.minutos ?? null)
const fechaHora = ref(props.registro?.fechaHora ?? props.fechaHoraInicial)
const valido = computed(() => Number(minutos.value) > 0)

// El cronómetro mide con la hora real (no cuenta ticks), así sigue bien
// aunque iOS pause la pantalla.
const inicio = ref(null)
const ahora = ref(0)
let timer = null
const corriendo = computed(() => inicio.value !== null)
const tiempo = computed(() => (corriendo.value ? formatoCronometro((ahora.value - inicio.value) / 1000) : '00:00'))

function iniciar() {
  if (corriendo.value) return
  inicio.value = Date.now()
  ahora.value = inicio.value
  timer = setInterval(() => { ahora.value = Date.now() }, 1000)
}
function detener() {
  if (!corriendo.value) return
  clearInterval(timer)
  const m = segundosAMinutos((Date.now() - inicio.value) / 1000)
  if (m > 0) minutos.value = m
  inicio.value = null
}
onBeforeUnmount(() => clearInterval(timer))

function guardar() {
  if (!valido.value) return
  emit('guardar', { minutos: Number(minutos.value), opcion: opcion.value, fechaHora: fechaHora.value })
  if (!props.registro) minutos.value = null
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label v-if="lista.length">{{ etiquetaOpcion }}
      <select v-model="opcion">
        <option v-for="o in lista" :key="o" :value="o">{{ o }}</option>
      </select>
    </label>
    <div class="cronometro">
      <span class="tiempo">{{ tiempo }}</span>
      <button v-if="!corriendo" type="button" @click="iniciar">Iniciar</button>
      <button v-else type="button" @click="detener">Detener</button>
    </div>
    <label>Minutos
      <input v-model="minutos" type="number" inputmode="numeric" min="1" placeholder="min" />
    </label>
    <div class="atajos">
      <button v-for="a in ATAJOS" :key="a" type="button" @click="minutos = a">{{ a }} min</button>
    </div>
    <label>Fecha y hora
      <input v-model="fechaHora" type="datetime-local" />
    </label>
    <button type="submit" :disabled="!valido">{{ registro ? 'Guardar cambios' : 'Guardar' }}</button>
  </form>
</template>

<style scoped>
.cronometro { display: flex; align-items: center; gap: 12px; }
.tiempo { font-size: 1.6rem; font-variant-numeric: tabular-nums; flex: 1; }
.atajos { display: flex; gap: 8px; }
.atajos button { flex: 1; }
</style>
