<script setup>
import { computed, ref } from 'vue'
import { usePesoStore } from '../stores/peso.js'
import { etiquetaLarga, fechaDe, horaDe } from '../utils/fecha.js'
import { formatearDiferencia, formatearKg, puntosGrafico } from '../utils/peso.js'

const peso = usePesoStore()
const kg = ref('')
const fechaHora = ref(peso.fechaHoraPorDefecto())
const error = ref('')

const ANCHO = 300
const ALTO = 120
const puntos = computed(() => puntosGrafico(peso.pesos, ANCHO, ALTO))
const linea = computed(() => puntos.value.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))

async function guardar() {
  error.value = ''
  try {
    await peso.agregar(kg.value, fechaHora.value)
    kg.value = ''
    fechaHora.value = peso.fechaHoraPorDefecto()
  } catch (e) {
    error.value = e.message
  }
}
async function corregir(p, evento) {
  if (!evento.target.value) return
  await peso.cambiar(p.id, { kg: p.kg, fechaHora: evento.target.value })
}
async function eliminar(p) {
  if (!window.confirm(`¿Eliminar el pesaje de ${formatearKg(p.kg)}?`)) return
  await peso.eliminar(p.id)
}
const dif = (p) => formatearDiferencia(p.diferencia)
</script>

<template>
  <section class="peso">
    <form class="form" @submit.prevent="guardar">
      <label>Peso (kg)
        <input v-model="kg" type="text" inputmode="decimal" placeholder="Ej: 78,4" autocomplete="off" />
      </label>
      <label>Fecha y hora
        <input v-model="fechaHora" type="datetime-local" />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" class="grande" :disabled="!kg.trim()">Guardar peso</button>
    </form>

    <div v-if="puntos.length > 1" class="grafico panel">
      <svg :viewBox="`0 0 ${ANCHO} ${ALTO}`" role="img" aria-label="Evolución del peso">
        <polyline :points="linea" fill="none" stroke="var(--acento-claro)" stroke-width="2" stroke-linejoin="round" />
        <circle v-for="p in puntos" :key="p.fechaHora" :cx="p.x" :cy="p.y" r="3.5" fill="var(--rosa)" />
      </svg>
      <p class="rango"><span>{{ formatearKg(Math.min(...peso.pesos.map((x) => x.kg))) }} mín.</span><span>{{ formatearKg(Math.max(...peso.pesos.map((x) => x.kg))) }} máx.</span></p>
    </div>

    <p v-if="!peso.historial.length" class="vacio">Todavía no cargaste ningún peso.</p>
    <ul v-else class="lista">
      <li v-for="p in peso.historial" :key="p.id" class="panel pesaje">
        <div class="datos">
          <strong>{{ formatearKg(p.kg) }}</strong>
          <small>{{ etiquetaLarga(fechaDe(p.fechaHora)) }} · {{ horaDe(p.fechaHora) }}</small>
        </div>
        <span v-if="p.diferencia !== null" class="dif" :class="{ baja: p.diferencia < -0.05, sube: p.diferencia > 0.05 }">{{ dif(p) }}</span>
        <input type="datetime-local" :value="p.fechaHora" aria-label="Corregir fecha y hora" @change="corregir(p, $event)" />
        <button type="button" class="eliminar" :aria-label="`Eliminar pesaje de ${formatearKg(p.kg)}`" @click="eliminar(p)">✕</button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.peso { display: grid; gap: 12px; }
.error { margin: 0; color: var(--rosa); }
.vacio { margin: 0; color: var(--texto-suave); }
.grafico { padding: 12px; border-radius: 14px; }
.grafico svg { width: 100%; height: auto; display: block; }
.rango { display: flex; justify-content: space-between; margin: 6px 0 0; font-size: .8rem; color: var(--texto-suave); }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.pesaje { display: grid; grid-template-columns: 1fr auto auto; gap: 8px; align-items: center; padding: 12px 14px; border-radius: 14px; }
.datos { display: grid; }
.datos small { color: var(--texto-suave); }
.dif { font-size: .9rem; color: var(--texto-suave); }
.dif.baja { color: var(--ok); }
.dif.sube { color: var(--rosa); }
.pesaje input { grid-column: 1 / 3; font: inherit; font-size: 14px; padding: 8px; border-radius: 8px; border: 1px solid var(--borde); background: rgba(0, 0, 0, .3); color: inherit; min-width: 0; }
.eliminar { border: 0; background: none; color: var(--texto-suave); font-size: 1.1rem; padding: 8px; grid-column: 3; grid-row: 1 / 3; }
</style>
