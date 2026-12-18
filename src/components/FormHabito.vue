<script setup>
import { computed, ref } from 'vue'
import { MAX_CARGAS_TOPE, opcionesDeTexto, validarHabito } from '../utils/habitos.js'

const props = defineProps({
  /** Hábito a editar; si no viene, el formulario es de alta. */
  habito: { type: Object, default: null },
  /** Meta vigente hoy del hábito que se edita. */
  metaActual: { type: Number, default: 30 }
})
const emit = defineEmits(['guardar', 'quitar'])

const nombre = ref(props.habito?.nombre ?? '')
const minutos = ref(props.habito ? props.metaActual : 30)
const maxCargas = ref(props.habito?.maxCargas ?? 1)
const opciones = ref((props.habito?.opciones ?? []).join('\n'))
const error = computed(() => validarHabito({ nombre: nombre.value, minutos: minutos.value, maxCargas: maxCargas.value }))

function guardar() {
  if (error.value) return
  emit('guardar', {
    nombre: nombre.value.trim(),
    minutos: Number(minutos.value),
    maxCargas: Number(maxCargas.value),
    opciones: opcionesDeTexto(opciones.value)
  })
  if (!props.habito) {
    nombre.value = ''
    minutos.value = 30
    maxCargas.value = 1
    opciones.value = ''
  }
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Nombre
      <input v-model="nombre" type="text" placeholder="Por ejemplo: Dibujo" />
    </label>
    <label>Meta mínima por día (minutos)
      <input v-model="minutos" type="number" inputmode="numeric" min="1" />
    </label>
    <label>Cargas por día que dan XP
      <select v-model="maxCargas">
        <option v-for="n in MAX_CARGAS_TOPE" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
    <label>Opciones al cargar (una por línea, opcional)
      <textarea v-model="opciones" rows="3" placeholder="Por ejemplo: Calle&#10;Caminadora" />
    </label>
    <p v-if="habito" class="chico">
      Si cambiás la meta, vale desde hoy: los días anteriores se siguen evaluando con la que tenían.
    </p>
    <button type="submit" :disabled="!!error">{{ habito ? 'Guardar cambios' : 'Agregar hábito' }}</button>
    <button v-if="habito" type="button" class="quitar" @click="emit('quitar')">Quitar este hábito</button>
  </form>
</template>

<style scoped>
textarea { font: inherit; font-size: 16px; padding: 12px; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); color: inherit; resize: vertical; }
.chico { margin: 0; font-size: .85rem; color: var(--texto-suave); }
.quitar { background: none !important; border: 1px solid var(--borde) !important; }
</style>
