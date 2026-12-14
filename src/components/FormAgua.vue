<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  vasoMl: { type: Number, required: true },
  fechaHoraInicial: { type: String, required: true },
  /** Registro a editar; si no viene, el formulario es de alta. */
  registro: { type: Object, default: null }
})
const emit = defineEmits(['guardar'])

const ml = ref(props.registro?.ml ?? null)
const fechaHora = ref(props.registro?.fechaHora ?? props.fechaHoraInicial)
const valido = computed(() => Number(ml.value) > 0)

function agregarVaso() {
  emit('guardar', { ml: props.vasoMl, fechaHora: fechaHora.value })
}
function guardar() {
  if (!valido.value) return
  emit('guardar', { ml: Number(ml.value), fechaHora: fechaHora.value })
  if (!props.registro) ml.value = null
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <button v-if="!registro" type="button" class="grande" @click="agregarVaso">+ 1 vaso ({{ vasoMl }} ml)</button>
    <label>O escribí los ml
      <input v-model="ml" type="number" inputmode="numeric" min="1" placeholder="ml" />
    </label>
    <label>Fecha y hora
      <input v-model="fechaHora" type="datetime-local" />
    </label>
    <button type="submit" :disabled="!valido">{{ registro ? 'Guardar cambios' : 'Guardar ml' }}</button>
  </form>
</template>
