<script setup>
import { computed, ref } from 'vue'
import { useJuegoStore } from '../stores/juego.js'
import {
  COLORES_CATEGORIA, COSTO, DESCANSO_EVENTO_DIAS, HABITOS, NOMBRES_HABITO, XP_POR_NIVEL, xpRacha
} from '../game/reglas.js'
import { etiquetaDia, hoyISO } from '../utils/fecha.js'

const juego = useJuegoStore()
const e = computed(() => juego.estado)
const color = computed(() => COLORES_CATEGORIA[e.value.categoriaIdx])
const porcentaje = computed(() => Math.round((e.value.xpEnNivel / XP_POR_NIVEL) * 100))

const fechaEvento = ref(hoyISO())
const fechaLibre = ref(hoyISO())
const mensaje = ref('')

const usados = computed(() => juego.canjes
  .filter((c) => c.tipo === 'evento' || c.tipo === 'diaLibre')
  .sort((a, b) => b.fecha.localeCompare(a.fecha)))

async function usar(tipo, fecha) {
  const r = await juego.canjear(tipo, fecha)
  mensaje.value = r.ok ? '¡Listo! Premio aplicado.' : r.motivo
}
async function quitar(c) {
  if (!window.confirm('¿Quitar este premio? Los tokens vuelven a tu cuenta.')) return
  await juego.quitarCanje(c.id)
}
const textoTipo = { evento: 'Evento permitido', diaLibre: 'Día libre' }
</script>

<template>
  <section class="perfil">
    <div class="hero panel" :style="{ '--cat': color }">
      <div class="medalla">{{ e.nivel }}</div>
      <div class="datos">
        <h2>{{ e.categoria }}</h2>
        <p>Nivel {{ e.nivel }} · Reset {{ e.resets }} · {{ e.xp.toLocaleString('es-AR') }} XP</p>
        <div class="barra"><div class="relleno" :style="{ width: porcentaje + '%' }" /></div>
        <p class="chico">Bonus de categoría: +{{ Math.round(e.bonus * 100) }}% de XP</p>
      </div>
    </div>

    <h3>Rachas</h3>
    <ul class="rachas">
      <li v-for="h in HABITOS" :key="h" class="panel">
        <span>{{ NOMBRES_HABITO[h] }}</span>
        <span class="dias">🔥 {{ e.rachas[h] }} <small>días</small></span>
        <small class="prox">+{{ xpRacha(e.rachas[h] + 1) }} XP mañana</small>
      </li>
    </ul>

    <h3>Tokens <span class="saldo">✦ {{ e.tokens }}</span></h3>
    <div class="premios">
      <div class="premio panel">
        <div>
          <strong>Evento permitido</strong> <span class="costo">{{ COSTO.evento }} ✦</span>
          <p class="chico">Un bar, un asado: los extras de ese día no restan XP y se mantiene la racha de alimentación.
            Descanso de {{ DESCANSO_EVENTO_DIAS }} días entre usos.
            <template v-if="e.proximoEvento && e.proximoEvento > hoyISO()">
              Disponible desde el {{ etiquetaDia(e.proximoEvento) }}.
            </template>
          </p>
        </div>
        <div class="accion">
          <input v-model="fechaEvento" type="date" :max="hoyISO()" aria-label="Día del evento" />
          <button type="button" :disabled="e.tokens < COSTO.evento" @click="usar('evento', fechaEvento)">Usar</button>
        </div>
      </div>
      <div class="premio panel">
        <div>
          <strong>Día libre</strong> <span class="costo">{{ COSTO.diaLibre }} ✦</span>
          <p class="chico">Congela todas las rachas ese día. No hay que cumplir metas, pero tampoco suma XP de metas.</p>
        </div>
        <div class="accion">
          <input v-model="fechaLibre" type="date" :max="hoyISO()" aria-label="Día libre" />
          <button type="button" :disabled="e.tokens < COSTO.diaLibre" @click="usar('diaLibre', fechaLibre)">Usar</button>
        </div>
      </div>
      <div class="premio panel">
        <div>
          <strong>Escudo de racha</strong> <span class="costo">{{ COSTO.escudo }} ✦</span>
          <p class="chico">Automático: si fallás un día y tenés tokens, protege la racha. Te avisamos al abrir la app y podés deshacerlo.</p>
        </div>
      </div>
    </div>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>

    <template v-if="usados.length">
      <h3>Premios usados</h3>
      <ul class="usados">
        <li v-for="c in usados" :key="c.id" class="panel">
          <span>{{ textoTipo[c.tipo] }} · {{ etiquetaDia(c.fecha) }}</span>
          <button type="button" :aria-label="`Quitar ${textoTipo[c.tipo]}`" @click="quitar(c)">✕</button>
        </li>
      </ul>
    </template>

    <h3>Cómo se gana</h3>
    <p class="chico ayuda">
      Cada carga da 100 XP (con un máximo por día) y cada meta cumplida 500 XP más el XP de racha.
      Un extra resta 200 XP. 1 token por día perfecto, 3 por semana perfecta (lunes a domingo) y 5 por cada reset.
    </p>
  </section>
</template>

<style scoped>
.perfil { padding-bottom: 8px; }
h3 { margin: 20px 0 8px; font-size: 1rem; color: var(--acento-claro); display: flex; justify-content: space-between; }
.saldo { color: var(--cian); text-shadow: 0 0 8px var(--cian); }
.panel { background: var(--panel); border-radius: 16px; }
.hero { display: flex; gap: 14px; align-items: center; padding: 16px; }
.medalla { flex: none; width: 72px; height: 72px; display: grid; place-items: center; border-radius: 50%; font-size: 1.8rem; font-weight: 800; color: #0b0720; background: radial-gradient(circle at 30% 25%, #fff, var(--cat)); box-shadow: 0 0 24px var(--cat); }
.datos { flex: 1; min-width: 0; }
h2 { margin: 0; color: var(--cat); text-shadow: 0 0 12px var(--cat); }
.datos p { margin: 2px 0; font-size: .9rem; color: var(--texto-suave); }
.barra { height: 8px; border-radius: 4px; background: rgba(0, 0, 0, .35); overflow: hidden; margin: 8px 0; }
.relleno { height: 100%; background: linear-gradient(90deg, var(--acento), var(--rosa)); box-shadow: 0 0 10px var(--rosa); transition: width .6s; }
.chico { font-size: .8rem !important; color: var(--texto-suave); margin: 4px 0 0; }
.rachas, .usados { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.rachas li { display: grid; grid-template-columns: 1fr auto; padding: 10px 14px; align-items: center; }
.dias { font-weight: 700; font-size: 1.1rem; }
.dias small { font-weight: 400; color: var(--texto-suave); }
.prox { grid-column: 1 / -1; color: var(--texto-suave); }
.premios { display: grid; gap: 10px; }
.premio { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.costo { color: var(--cian); font-weight: 700; margin-left: 6px; }
.accion { display: flex; gap: 8px; }
.accion input { flex: 1; min-width: 0; font: inherit; font-size: 16px; padding: 10px; border-radius: 10px; border: 1px solid var(--borde); background: rgba(0, 0, 0, .3); color: inherit; }
.accion button { padding: 10px 18px; border: 0; border-radius: 10px; background: var(--acento-fuerte); color: #fff; font: inherit; }
.accion button:disabled { opacity: .4; }
.mensaje { margin: 10px 0 0; color: var(--ok); }
.usados li { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; }
.usados button { border: 0; background: none; color: inherit; opacity: .85; padding: 6px; min-width: 44px; min-height: 44px; }
.ayuda { line-height: 1.5; }
</style>
