<script setup>
import { computed, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import Fijos from './Fijos.vue'
import Tarjetas from './Tarjetas.vue'
import Simular from './Simular.vue'
import GastosDatos from './GastosDatos.vue'

const sub = defineModel('sub', { type: String, default: 'fijos' })
defineEmits(['volver'])
const gastos = useGastosStore()

/** Pantallas de «Más». Simular solo aparece con un Excel cargado. */
const SUBS = computed(() => [
  { id: 'fijos', texto: 'Fijos' },
  { id: 'tarjetas', texto: 'Tarjetas' },
  ...(gastos.avanzado ? [{ id: 'simular', texto: 'Simular' }] : []),
  { id: 'datos', texto: 'Datos' }
])
watch(() => gastos.avanzado, (a) => { if (!a && sub.value === 'simular') sub.value = 'fijos' })
</script>

<template>
  <div class="mas">
    <button type="button" class="volver" @click="$emit('volver')">‹ Volver a hábitos</button>
    <nav class="chips" aria-label="Más opciones de gastos">
      <button v-for="s in SUBS" :key="s.id" type="button" class="chip" :class="{ sel: sub === s.id }"
        :aria-current="sub === s.id ? 'page' : undefined" @click="sub = s.id">{{ s.texto }}</button>
    </nav>
    <Fijos v-if="sub === 'fijos'" />
    <Tarjetas v-else-if="sub === 'tarjetas'" />
    <Simular v-else-if="sub === 'simular' && gastos.avanzado" />
    <GastosDatos v-else />
  </div>
</template>

<style scoped>
.volver { border: 1px solid var(--borde); background: var(--panel); color: var(--acento-claro); font: inherit; padding: 8px 14px; border-radius: 12px; min-height: 40px; margin-bottom: 12px; }
.chips { margin-bottom: 14px; }
</style>
