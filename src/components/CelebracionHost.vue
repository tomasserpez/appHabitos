<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useJuegoStore } from '../stores/juego.js'
import { COLORES_CATEGORIA, NOMBRES_HABITO } from '../game/reglas.js'

const props = defineProps({ efectos: { type: Boolean, default: true } })
const juego = useJuegoStore()

const toasts = ref([])
const cola = ref([]) // celebraciones grandes, de a una
const actual = computed(() => cola.value[0] ?? null)
let contador = 0
const temporizadores = new Set()

function programar(fn, ms) {
  const t = setTimeout(() => { temporizadores.delete(t); fn() }, ms)
  temporizadores.add(t)
}

function mostrarToast(texto, clase) {
  const id = ++contador
  toasts.value.push({ id, texto, clase })
  programar(() => { toasts.value = toasts.value.filter((t) => t.id !== id) }, props.efectos ? 2400 : 1800)
}

function cerrarGrande() {
  cola.value.shift()
}
watch(actual, (c) => {
  if (c) programar(() => { if (actual.value === c) cerrarGrande() }, props.efectos ? 3200 : 2500)
})

// Las celebraciones llegan al store; acá se reparten entre avisos chicos y pantallas grandes.
watch(() => juego.celebraciones.length, () => {
  let c
  while ((c = juego.siguienteCelebracion())) {
    if (c.tipo === 'xp') mostrarToast(`+${c.cantidad} XP`, 'xp')
    else if (c.tipo === 'meta') mostrarToast(`¡Meta cumplida: ${NOMBRES_HABITO[c.habito]}!`, 'meta')
    else cola.value.push(c)
  }
})
onBeforeUnmount(() => temporizadores.forEach(clearTimeout))

const titulo = computed(() => {
  const c = actual.value
  if (!c) return ''
  if (c.tipo === 'nivel') return `¡Nivel ${c.nivel}!`
  if (c.tipo === 'reset') return `¡Reset ${c.resets}!`
  return `¡Categoría ${c.categoria}!`
})
const subtitulo = computed(() => {
  const c = actual.value
  if (!c) return ''
  if (c.tipo === 'nivel') return 'Subiste de nivel'
  if (c.tipo === 'reset') return 'Completaste los 100 niveles: +5 tokens'
  return 'Un nuevo rango, y +5% de XP'
})
</script>

<template>
  <div class="celebraciones" :class="{ calmo: !efectos }">
    <div class="toasts" aria-live="polite">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="t.clase">
        <template v-if="efectos && t.clase === 'meta'">
          <i v-for="n in 8" :key="n" class="chispa" :style="{ '--a': n * 45 + 'deg' }" />
        </template>
        {{ t.texto }}
      </div>
    </div>
    <div v-if="actual" class="grande" role="dialog" :aria-label="titulo" @click="cerrarGrande">
      <div class="medalla" :class="actual.tipo">
        <span v-if="efectos" class="onda" /><span v-if="efectos" class="onda dos" />
        <strong>{{ titulo }}</strong>
        <small>{{ subtitulo }}</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toasts { position: fixed; top: calc(env(safe-area-inset-top) + 10px); left: 0; right: 0; z-index: 50; display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: none; }
.toast { position: relative; padding: 10px 18px; border-radius: 999px; font-weight: 700; background: var(--panel-solida); border: 1px solid var(--borde); animation: sube-toast 2.4s ease-out forwards; }
.toast.xp { color: #ffe27a; text-shadow: 0 0 10px #ffb400; }
.toast.meta { color: var(--ok); text-shadow: 0 0 10px var(--ok); }
.chispa { position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; border-radius: 50%; background: #fff; box-shadow: 0 0 8px var(--ok); animation: chispa 1s ease-out forwards; }
.grande { position: fixed; inset: 0; z-index: 45; display: grid; place-items: center; background: rgba(4, 2, 16, .72); animation: aparece .3s ease-out; }
.medalla { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 36px 40px; border-radius: 28px; text-align: center; background: var(--panel-solida); border: 1px solid var(--acento); box-shadow: 0 0 40px rgba(139, 92, 246, .6); animation: pop .6s cubic-bezier(.2, 1.4, .4, 1); }
.medalla strong { font-size: 2rem; background: linear-gradient(90deg, #ffe27a, var(--rosa), var(--cian)); -webkit-background-clip: text; background-clip: text; color: transparent; }
.medalla small { color: var(--texto-suave); }
.onda { position: absolute; inset: 0; border-radius: 28px; border: 2px solid var(--rosa); animation: onda 1.6s ease-out infinite; }
.onda.dos { animation-delay: .8s; border-color: var(--cian); }
.calmo .toast, .calmo .medalla, .calmo .grande { animation: none; }
.calmo .toast { opacity: 1; }

@keyframes sube-toast { 0% { opacity: 0; transform: translateY(14px) scale(.9); } 12% { opacity: 1; transform: none; } 80% { opacity: 1; } 100% { opacity: 0; transform: translateY(-16px); } }
@keyframes chispa { to { transform: rotate(var(--a)) translateX(46px) scale(0); opacity: 0; } }
@keyframes aparece { from { opacity: 0; } }
@keyframes pop { from { transform: scale(.4); opacity: 0; } }
@keyframes onda { to { transform: scale(1.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .toast, .medalla, .grande, .onda, .chispa { animation: none !important; }
  .toast { opacity: 1; }
}
</style>
