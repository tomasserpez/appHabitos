<script setup>
import { computed, ref } from 'vue'
import { useRegistroStore } from '../stores/registro.js'

const store = useRegistroStore()
const vaso = ref(store.vasoMl)
const pieza = ref(store.piezaActual)
const efectos = ref(store.efectos)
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
      <label class="interruptor">
        <input v-model="efectos" type="checkbox" @change="store.guardarConfig('efectos', efectos)" />
        <span>
          Efectos visuales
          <small>Apagalos para ahorrar batería: el fondo queda quieto y sin animaciones.</small>
        </span>
      </label>
      <button type="submit" :disabled="!valido">Guardar ajustes</button>
      <p v-if="guardado" class="ok" role="status">Ajustes guardados.</p>
    </form>
  </section>
</template>

<style scoped>
h2 { margin: 0 0 4px; font-size: 1.4rem; }
.ok { color: var(--ok); margin: 0; }
.interruptor { flex-direction: row !important; align-items: center; gap: 12px !important; padding: 12px; border-radius: 12px; background: var(--panel); }
.interruptor input { width: 22px; height: 22px; flex: none; accent-color: var(--acento); }
.interruptor small { display: block; color: var(--texto-suave); margin-top: 2px; }
</style>
