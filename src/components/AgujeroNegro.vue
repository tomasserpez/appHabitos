<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps({
  habito: { type: String, required: true },
  valor: { type: Number, required: true },
  efectos: { type: Boolean, default: true }
})
const emit = defineEmits(['fin'])

let timer = null
onMounted(() => {
  if (props.efectos) timer = setTimeout(() => emit('fin'), 4200)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="agujero" role="alertdialog" :aria-label="`Racha de ${habito} perdida`" @click="emit('fin')">
    <template v-if="efectos">
      <div class="escena">
        <div class="halo" />
        <div class="disco" />
        <div class="centro" />
        <div class="numero">{{ valor }}</div>
        <div class="cero">0</div>
      </div>
      <p class="texto">Racha de {{ habito }} perdida</p>
    </template>
    <template v-else>
      <div class="calmo">
        <p class="texto">Racha de {{ habito }} perdida</p>
        <p class="resumen">{{ valor }} → 0</p>
        <button type="button">Continuar</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.agujero { position: fixed; inset: 0; z-index: 40; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(3, 2, 12, .92); animation: aparece .4s ease-out; }
.escena { position: relative; width: 260px; height: 260px; }
.halo { position: absolute; inset: -40px; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 120, 60, .35), rgba(139, 92, 246, .25) 55%, transparent); animation: pulsa 2.4s ease-in-out infinite; }
.disco { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 0deg, #1a0d3a, #ff8a3d, #ffd36b, #ff5fa8, #6b3df0, #1a0d3a); filter: blur(1px); mask: radial-gradient(circle, transparent 28%, #000 30%, #000 62%, transparent 70%); -webkit-mask: radial-gradient(circle, transparent 28%, #000 30%, #000 62%, transparent 70%); animation: gira 3s linear infinite; transform: rotateX(62deg); }
.centro { position: absolute; left: 50%; top: 50%; width: 92px; height: 92px; margin: -46px 0 0 -46px; border-radius: 50%; background: #000; box-shadow: 0 0 30px 8px rgba(0, 0, 0, .9), 0 0 0 3px rgba(255, 190, 120, .55); }
.numero { position: absolute; left: 50%; top: 50%; font-size: 4.5rem; font-weight: 800; color: #fff; text-shadow: 0 0 16px var(--rosa); transform: translate(-50%, -50%); transform-origin: center; animation: absorbe 2.4s cubic-bezier(.6, 0, .9, .4) .5s forwards; }
.cero { position: absolute; left: 50%; top: 50%; font-size: 2.6rem; font-weight: 800; color: var(--texto-suave); transform: translate(-50%, -50%) scale(0); opacity: 0; animation: surge .6s ease-out 3s forwards; }
.texto { margin-top: 36px; font-size: 1.15rem; color: var(--acento-claro); text-align: center; }
.calmo { text-align: center; padding: 24px; }
.resumen { font-size: 2rem; margin: 8px 0 20px; }
.calmo button { padding: 12px 28px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; }

@keyframes aparece { from { opacity: 0; } }
@keyframes gira { to { transform: rotateX(62deg) rotateZ(360deg); } }
@keyframes pulsa { 50% { transform: scale(1.12); opacity: .75; } }
@keyframes absorbe {
  0% { transform: translate(-50%, -50%) rotate(0) scale(1); opacity: 1; filter: blur(0); }
  70% { opacity: 1; }
  100% { transform: translate(-50%, -50%) rotate(900deg) scale(0); opacity: 0; filter: blur(6px); }
}
@keyframes surge { to { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .agujero, .halo, .disco, .numero, .cero { animation: none !important; }
  .cero { transform: translate(-50%, -50%) scale(1); opacity: 1; }
  .numero { display: none; }
}
</style>
