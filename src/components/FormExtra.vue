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

const descripcion = ref(props.registro?.descripcion ?? '')
const comida = ref(props.registro?.comida ?? '')
const fechaHora = ref(props.registro?.fechaHora ?? props.fechaHoraInicial)
const valido = computed(() => descripcion.value.trim().length > 0)

function guardar() {
  if (!valido.value) return
  emit('guardar', {
    descripcion: descripcion.value.trim(),
    comida: comida.value || null,
    fechaHora: fechaHora.value
  })
  if (!props.registro) descripcion.value = ''
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>¿Qué fue el extra?
      <input v-model="descripcion" list="sugerencias-extra" placeholder="Ej: alfajor" autocomplete="off" />
      <datalist id="sugerencias-extra">
        <option v-for="s in sugerencias" :key="s" :value="s" />
      </datalist>
    </label>
    <label>Comida asociada
      <select v-model="comida">
        <option value="">Ninguna</option>
        <option v-for="c in COMIDAS" :key="c" :value="c">{{ c }}</option>
      </select>
    </label>
    <label>Fecha y hora
      <input v-model="fechaHora" type="datetime-local" />
    </label>
    <button type="submit" :disabled="!valido">{{ registro ? 'Guardar cambios' : 'Guardar extra' }}</button>
  </form>
</template>
