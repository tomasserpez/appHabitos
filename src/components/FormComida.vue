<script setup>
import { computed, ref } from 'vue'
import { COMIDAS } from '../utils/metas.js'

const props = defineProps({
  fechaHoraInicial: { type: String, required: true },
  sugerencias: { type: Array, default: () => [] },
  /** Registro a editar; si no viene, el formulario es de alta. */
  registro: { type: Object, default: null }
})
const emit = defineEmits(['guardar'])

const tipo = ref(props.registro?.tipo ?? COMIDAS[0])
const descripcion = ref(props.registro?.descripcion ?? '')
const fechaHora = ref(props.registro?.fechaHora ?? props.fechaHoraInicial)
const valido = computed(() => descripcion.value.trim().length > 0)

function guardar() {
  if (!valido.value) return
  emit('guardar', { tipo: tipo.value, descripcion: descripcion.value.trim(), fechaHora: fechaHora.value })
  if (!props.registro) descripcion.value = ''
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Comida
      <select v-model="tipo">
        <option v-for="c in COMIDAS" :key="c" :value="c">{{ c }}</option>
      </select>
    </label>
    <label>¿Qué comiste?
      <input v-model="descripcion" list="sugerencias-comida" placeholder="Ej: tostadas con queso" autocomplete="off" />
      <datalist id="sugerencias-comida">
        <option v-for="s in sugerencias" :key="s" :value="s" />
      </datalist>
    </label>
    <label>Fecha y hora
      <input v-model="fechaHora" type="datetime-local" />
    </label>
    <button type="submit" :disabled="!valido">{{ registro ? 'Guardar cambios' : 'Guardar comida' }}</button>
  </form>
</template>
