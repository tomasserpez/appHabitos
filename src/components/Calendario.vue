<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRegistroStore } from '../stores/registro.js'
import { celdasMes, nombreMes, sumarMeses } from '../utils/calendario.js'
import { hoyISO } from '../utils/fecha.js'

const emit = defineEmits(['elegir'])
const store = useRegistroStore()

const [anioHoy, mesHoy] = hoyISO().split('-').map(Number)
const ym = ref({ anio: anioHoy, mes: mesHoy })
const SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const cargar = () => store.cargarResumenMes(ym.value.anio, ym.value.mes)
onMounted(cargar)
watch(ym, cargar)

function total(fecha) {
  return store.resumenMes[fecha]?.total ?? 2 + store.habitosActivos.length
}
function cumplidas(fecha) {
  return store.resumenMes[fecha]?.cumplidas ?? 0
}
/** Intensidad del color (0 a 4) según la proporción de metas cumplidas. */
function nivel(fecha) {
  return Math.ceil((cumplidas(fecha) * 4) / total(fecha))
}
function cambiarMes(delta) {
  ym.value = sumarMeses(ym.value, delta)
}
const esFuturo = (fecha) => fecha > hoyISO()
</script>

<template>
  <section class="calendario">
    <header>
      <button type="button" aria-label="Mes anterior" @click="cambiarMes(-1)">‹</button>
      <h2>{{ nombreMes(ym.anio, ym.mes) }}</h2>
      <button type="button" aria-label="Mes siguiente" @click="cambiarMes(1)">›</button>
    </header>
    <div class="grilla semana">
      <span v-for="(d, i) in SEMANA" :key="i">{{ d }}</span>
    </div>
    <div class="grilla">
      <template v-for="(fecha, i) in celdasMes(ym.anio, ym.mes)" :key="i">
        <span v-if="!fecha" class="vacio" />
        <button v-else type="button" class="celda" :class="['n' + nivel(fecha), { hoy: fecha === hoyISO() }]"
          :disabled="esFuturo(fecha)" :aria-label="`${fecha}: ${cumplidas(fecha)} de ${total(fecha)} metas`"
          @click="emit('elegir', fecha)">
          {{ Number(fecha.slice(8)) }}
        </button>
      </template>
    </div>
    <p class="leyenda">Cada día muestra cuántas metas cumpliste.</p>
  </section>
</template>

<style scoped>
header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
h2 { margin: 0; font-size: 1.2rem; }
h2::first-letter { text-transform: uppercase; }
header button { border: 0; background: var(--panel); color: inherit; font-size: 1.4rem; width: 44px; height: 44px; border-radius: 12px; }
.grilla { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.semana { opacity: .6; text-align: center; margin-bottom: 6px; font-size: .85rem; }
.celda { display: block; width: 100%; padding: 0; margin: 0; text-align: center; aspect-ratio: 1; border: 2px solid transparent; border-radius: 12px; background: var(--panel); color: inherit; font: inherit; }
.celda:disabled { opacity: .25; }
.celda.hoy { border-color: var(--acento-claro); }
.celda.n1 { background: var(--n1); }
.celda.n2 { background: var(--n2); }
.celda.n3 { background: var(--n3); }
.celda.n4 { background: var(--n4); }
.leyenda { opacity: .6; font-size: .85rem; margin-top: 16px; }
</style>
