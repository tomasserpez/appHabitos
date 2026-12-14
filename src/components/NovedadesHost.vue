<script setup>
import { computed, ref, watch } from 'vue'
import { useJuegoStore } from '../stores/juego.js'
import { COSTO, NOMBRES_HABITO } from '../game/reglas.js'
import { etiquetaDia } from '../utils/fecha.js'
import AgujeroNegro from './AgujeroNegro.vue'

defineProps({ efectos: { type: Boolean, default: true } })
const juego = useJuegoStore()

const escudosConfirmados = ref(false)
const indicePerdida = ref(0)

const escudos = computed(() => juego.novedades.escudos)
const perdidas = computed(() => juego.novedades.perdidas)
const mostrarEscudos = computed(() => escudos.value.length > 0 && !escudosConfirmados.value)
const perdidaActual = computed(() => (escudosConfirmados.value || escudos.value.length === 0
  ? perdidas.value[indicePerdida.value] ?? null
  : null))

// Cuando termina el aviso de escudos y no hay pérdidas, se marca todo como visto.
watch([mostrarEscudos, perdidaActual, () => juego.vistoHasta], () => {
  const hayAlgo = escudos.value.length > 0 || perdidas.value.length > 0
  if (hayAlgo && !mostrarEscudos.value && !perdidaActual.value) {
    juego.marcarVisto().then(() => {
      escudosConfirmados.value = false
      indicePerdida.value = 0
    })
  }
})

function deshacer(e) {
  return juego.rechazarEscudo(e.fecha, e.categoria)
}
function continuar() {
  escudosConfirmados.value = true
}
function siguientePerdida() {
  indicePerdida.value += 1
}
</script>

<template>
  <div v-if="mostrarEscudos" class="velo" role="dialog" aria-label="Escudos aplicados">
    <section class="aviso panel">
      <h2>🛡 Escudos aplicados</h2>
      <p class="sub">Protegimos tus rachas automáticamente. Si preferís dejarlas perder, podés deshacerlo.</p>
      <ul>
        <li v-for="e in escudos" :key="e.fecha + e.categoria">
          <span>
            Racha de <strong>{{ NOMBRES_HABITO[e.categoria] }}</strong> ({{ e.valor }} días),
            {{ etiquetaDia(e.fecha) }}. −{{ COSTO.escudo }} tokens
          </span>
          <button type="button" class="deshacer" @click="deshacer(e)">Deshacer</button>
        </li>
      </ul>
      <button type="button" class="seguir" @click="continuar">Continuar</button>
    </section>
  </div>
  <AgujeroNegro v-if="perdidaActual" :key="perdidaActual.fecha + perdidaActual.categoria"
    :habito="NOMBRES_HABITO[perdidaActual.categoria]" :valor="perdidaActual.valor" :efectos="efectos"
    @fin="siguientePerdida" />
</template>

<style scoped>
.velo { position: fixed; inset: 0; z-index: 35; display: grid; place-items: center; padding: 20px; background: rgba(4, 2, 16, .78); }
.aviso { width: 100%; max-width: 420px; padding: 20px; border-radius: 20px; background: var(--panel-solida); }
h2 { margin: 0 0 4px; font-size: 1.3rem; }
.sub { margin: 0 0 12px; color: var(--texto-suave); font-size: .9rem; }
ul { list-style: none; margin: 0 0 16px; padding: 0; display: flex; flex-direction: column; gap: 8px; }
li { display: flex; gap: 10px; align-items: center; justify-content: space-between; padding: 10px 12px; border-radius: 12px; background: rgba(0, 0, 0, .25); font-size: .9rem; }
.deshacer { flex: none; border: 1px solid var(--borde); background: none; color: var(--acento-claro); border-radius: 10px; padding: 8px 12px; font: inherit; }
.seguir { width: 100%; padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; }
</style>
