<script setup>
import { computed } from 'vue'
import { useJuegoStore } from '../stores/juego.js'
import { COLORES_CATEGORIA, XP_POR_NIVEL } from '../game/reglas.js'

const juego = useJuegoStore()
const e = computed(() => juego.estado)
const color = computed(() => COLORES_CATEGORIA[e.value.categoriaIdx])
const porcentaje = computed(() => Math.round((e.value.xpEnNivel / XP_POR_NIVEL) * 100))
</script>

<template>
  <section class="barra-nivel" :style="{ '--cat': color }" aria-label="Nivel">
    <div class="insignia">{{ e.nivel }}</div>
    <div class="centro">
      <div class="fila">
        <span class="cat">{{ e.categoria }}</span>
        <span class="xp">{{ e.xpEnNivel }} / {{ XP_POR_NIVEL }} XP</span>
      </div>
      <div class="barra"><div class="relleno" :style="{ width: porcentaje + '%' }" /></div>
    </div>
    <div class="tokens" title="Tokens">✦ {{ e.tokens }}</div>
  </section>
</template>

<style scoped>
.barra-nivel { display: flex; align-items: center; gap: 12px; padding: 10px 14px; margin-bottom: 14px; border-radius: 16px; background: var(--panel); }
.insignia { width: 44px; height: 44px; flex: none; display: grid; place-items: center; border-radius: 50%; font-weight: 700; font-size: 1.1rem; color: #0b0720; background: radial-gradient(circle at 30% 25%, #fff, var(--cat)); box-shadow: 0 0 14px var(--cat); }
.centro { flex: 1; min-width: 0; }
.fila { display: flex; justify-content: space-between; font-size: .85rem; margin-bottom: 6px; }
.cat { font-weight: 600; color: var(--cat); }
.xp { color: var(--texto-suave); font-variant-numeric: tabular-nums; }
.barra { height: 8px; border-radius: 4px; background: rgba(0, 0, 0, .35); overflow: hidden; }
.relleno { height: 100%; background: linear-gradient(90deg, var(--acento), var(--rosa)); box-shadow: 0 0 10px var(--rosa); transition: width .6s; }
.tokens { font-weight: 600; color: var(--cian); text-shadow: 0 0 8px var(--cian); }
</style>
