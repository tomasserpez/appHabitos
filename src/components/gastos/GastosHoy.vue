<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { previstosPendientes } from '../../gastos/logica.js'
import { diaMes, importe, mesLargo, pesos } from '../../gastos/formato.js'
import { avisosSimples } from '../../gastos/modo.js'
import { hoyISO } from '../../utils/fecha.js'

const emit = defineEmits(['atajo', 'cargar', 'datos'])
const gastos = useGastosStore()
const error = ref('')

const panel = computed(() => gastos.estado?.panelHoy)
const avisos = computed(() => (gastos.avanzado ? gastos.estado?.avisos ?? [] : avisosSimples(gastos.estado?.avisos ?? [])))
const previstos = computed(() => previstosPendientes(gastos.db, hoyISO()))
const enBlanco = computed(() => gastos.db.Tarjetas.length === 0 && gastos.db.Movimientos.length === 0 && gastos.db.Fijos.length === 0)

/** Registra hoy un movimiento previsto (sueldo, alquiler...) con su monto vigente. */
async function registrar(p) {
  error.value = ''
  try {
    await gastos.cambiar('agregar', {
      tipo: p.tipo, fecha: hoyISO(), monto: p.monto, moneda: p.moneda, medio: p.medio,
      categoria: p.categoria, detalle: p.nombre, fijoId: p.id, mes: p.mes
    })
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <div v-if="gastos.errorCalculo" class="aviso error">No pude calcular: {{ gastos.errorCalculo }}</div>
  <div v-else-if="panel">
    <div v-if="enBlanco" class="tarjeta-g">
      <h2>Gestor en blanco</h2>
      <p>Todavía no hay datos. Podés cargar tu Excel o empezar a mano.</p>
      <div class="acciones">
        <button type="button" @click="emit('datos')">Cargar archivo</button>
        <button type="button" @click="emit('cargar')">Cargar un gasto</button>
      </div>
    </div>

    <div class="tarjeta-g">
      <h2>Plata para comida · {{ mesLargo(panel.mes) }}</h2>
      <p class="grande">{{ pesos(panel.comida.queda) }}</p>
      <p class="chico">
        de {{ pesos(panel.comida.reserva) }} · gastado {{ pesos(panel.comida.gastado) }}
        <template v-if="panel.enCurso && panel.comida.reserva > 0"> · {{ pesos(panel.comida.porDia) }} por día ({{ panel.comida.dias }} días)</template>
      </p>
    </div>

    <div v-if="gastos.avanzado && panel.vencimiento" class="tarjeta-g">
      <h2>Próximo vencimiento</h2>
      <p class="grande">{{ pesos(panel.vencimiento.monto) }}</p>
      <p class="chico">
        {{ panel.vencimiento.nombre }} · {{ diaMes(panel.vencimiento.vto) }}
        ({{ panel.vencimiento.dias === 0 ? 'hoy' : `en ${panel.vencimiento.dias} días` }})<template v-if="panel.vencimiento.estimado"> · estimado</template>
      </p>
    </div>

    <div v-if="gastos.avanzado && gastos.estado.deudaTotal > 0" class="tarjeta-g">
      <h2>Deuda de tarjetas</h2>
      <p class="grande">{{ pesos(gastos.estado.deudaTotal) }}</p>
      <p v-if="panel.deuda.libre" class="chico">Libre estimado: {{ mesLargo(panel.deuda.libre) }}</p>
    </div>

    <div v-if="avisos.length" class="tarjeta-g">
      <h2>Avisos</h2>
      <ul class="lista"><li v-for="a in avisos" :key="a">{{ a }}</li></ul>
    </div>

    <div v-if="previstos.length" class="tarjeta-g">
      <h2>Previsto sin registrar</h2>
      <ul class="lista">
        <li v-for="p in previstos" :key="p.id" class="fila">
          <span>{{ p.nombre }} · {{ importe(p.monto, p.moneda) }}</span>
          <button type="button" @click="registrar(p)">Registrar</button>
        </li>
      </ul>
      <p v-if="error" class="aviso error">{{ error }}</p>
    </div>

    <div class="tarjeta-g">
      <h2>Atajos</h2>
      <div class="chips">
        <button v-for="a in panel.atajos" :key="a.nombre" type="button" @click="emit('atajo', a)">{{ a.nombre }}</button>
      </div>
    </div>

    <div v-if="panel.ultimosMios.length" class="tarjeta-g">
      <h2>Lo último que cargaste</h2>
      <ul class="lista">
        <li v-for="u in panel.ultimosMios" :key="u.id" class="fila">
          <span>{{ diaMes(u.fecha) }} · {{ u.nombre }}</span>
          <span :class="u.tipo === 'ingreso' ? 'ingreso' : ''">{{ u.tipo === 'ingreso' ? '+' : '' }}{{ importe(u.monto, u.moneda) }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h2 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
.grande { margin: 0; font-size: 1.8rem; font-weight: 700; text-shadow: 0 0 12px var(--acento); }
.chico { margin: 4px 0 0; font-size: .85rem; color: var(--texto-suave); }
p { margin: 6px 0; }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fila { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ingreso { color: var(--ok); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips button, .acciones button, .fila button { border: 1px solid var(--borde); background: var(--n1); color: inherit; font: inherit; padding: 8px 14px; border-radius: 999px; }
.acciones { display: flex; gap: 8px; flex-wrap: wrap; }
.aviso.error { color: var(--rosa); }
</style>
