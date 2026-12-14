<script setup>
import { computed, ref } from 'vue'
import { useRegistroStore } from '../stores/registro.js'

const store = useRegistroStore()
const vaso = ref(store.vasoMl)
const pieza = ref(store.piezaActual)
const guardado = ref(false)
const valido = computed(() => Number(vaso.value) > 0 && pieza.value.trim().length > 0)

async function guardar() {
  if (!valido.value) return
  await store.guardarConfig('vasoMl', Number(vaso.value))
  await store.guardarConfig('piezaActual', pieza.value.trim())
  guardado.value = true
}
</script>

<template>
  <section>
    <h2>Ajustes</h2>
    <form class="form" @submit.prevent="guardar" @input="guardado = false">
      <label>Tamaño del vaso (ml)
        <input v-model="vaso" type="number" inputmode="numeric" min="1" />
      </label>
      <label>Pieza de piano actual
        <input v-model="pieza" type="text" />
      </label>
      <button type="submit" :disabled="!valido">Guardar ajustes</button>
      <p v-if="guardado" class="ok" role="status">Ajustes guardados.</p>
    </form>
  </section>
</template>

<style scoped>
h2 { margin: 0 0 4px; font-size: 1.4rem; }
.ok { color: #5fd38d; margin: 0; }
</style>
