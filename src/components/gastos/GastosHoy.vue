<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { previstosPendientes } from '../../gastos/logica.js'
import { diaMes, iconoCategoria, importe, mesLargo, pesos } from '../../gastos/formato.js'
import { avisosSimples } from '../../gastos/modo.js'
import { hoyISO } from '../../utils/fecha.js'
import Desplegable from './Desplegable.vue'

const emit = defineEmits(['atajo', 'cargar', 'mas'])
const gastos = useGastosStore()
const error = ref('')

const panel = computed(() => gastos.estado?.panelHoy)
const avisos = computed(() => (gastos.avanzado ? gastos.estado?.avisos ?? [] : avisosSimples(gastos.estado?.avisos ?? [])))
const previstos = computed(() => previstosPendientes(gastos.db, hoyISO()))
const enBlanco = computed(() => gastos.db.Tarjetas.length === 0 && gastos.db.Movimientos.length === 0 && gastos.db.Fijos.length === 0)
const porcentaje = computed(() => Math.round((panel.value?.deuda.avance ?? 0) * 100))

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
async function borrar(u) {
  error.value = ''
  if (!window.confirm(`¿Borrar «${u.nombre}»?`)) return
  try {
    await gastos.cambiar('borrar', { tabla: u.tabla, id: u.id })
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <div v-if="gastos.errorCalculo" class="aviso">No pude calcular: {{ gastos.errorCalculo }}</div>
  <div v-else-if="panel">
    <div v-if="enBlanco" class="caja">
      <h2>🪐 Gestor en blanco</h2>
      <p class="suave">Todavía no hay datos. Podés cargar tu Excel o empezar a mano.</p>
      <div class="chips">
        <button type="button" class="chip" @click="emit('mas', 'datos')">📥 Cargar archivo</button>
        <button type="button" class="chip" @click="emit('cargar')">➕ Cargar un gasto</button>
      </div>
    </div>

    <div class="caja">
      <p class="dato">
        <span class="icono">🍎</span>
        <span>
          <span class="etiqueta">Plata para comida · {{ mesLargo(panel.mes) }}</span><br />
          <span class="valor">{{ pesos(panel.comida.queda) }}</span>
        </span>
      </p>
      <p class="suave">
        de {{ pesos(panel.comida.reserva) }} · gastado {{ pesos(panel.comida.gastado) }}
        <template v-if="panel.enCurso && panel.comida.reserva > 0"> · {{ pesos(panel.comida.porDia) }} por día ({{ panel.comida.dias }} días)</template>
      </p>
    </div>

    <div v-if="gastos.avanzado && gastos.estado.deudaTotal > 0" class="caja">
      <p class="dato">
        <span class="icono">💳</span>
        <span>
          <span class="etiqueta">Deuda</span><br />
          <span class="valor">{{ pesos(gastos.estado.deudaTotal) }}</span>
        </span>
      </p>
      <p v-if="panel.deuda.libre" class="suave">Fin: {{ mesLargo(panel.deuda.libre) }}</p>
      <div class="barra" role="progressbar" :aria-valuenow="porcentaje" aria-valuemin="0" aria-valuemax="100"><span :style="{ width: porcentaje + '%' }" /></div>
      <p class="suave">Pagado: {{ porcentaje }}%</p>
    </div>

    <div v-if="gastos.avanzado && panel.vencimiento" class="caja">
      <p class="dato">
        <span class="icono">⏰</span>
        <span>
          <span class="etiqueta">{{ panel.vencimiento.dias === 0 ? 'Vence hoy' : `Vence en ${panel.vencimiento.dias} días` }}</span><br />
          <span class="valor">{{ pesos(panel.vencimiento.monto) }}</span>
        </span>
      </p>
      <p class="suave">{{ panel.vencimiento.nombre }} · {{ diaMes(panel.vencimiento.vto) }}<template v-if="panel.vencimiento.estimado"> · estimado</template></p>
    </div>

    <div v-if="avisos.length" class="caja">
      <h2>⚠️ Avisos</h2>
      <p v-for="a in avisos" :key="a" class="aviso">{{ a }}</p>
    </div>

    <div v-if="previstos.length" class="caja">
      <h2>🗓️ Previsto sin registrar</h2>
      <div v-for="p in previstos" :key="p.id" class="fila">
        <span class="nombre">{{ p.nombre }}<span class="detalle">{{ importe(p.monto, p.moneda) }}</span></span>
        <button type="button" class="chip-chico" @click="registrar(p)">Registrar</button>
      </div>
      <p v-if="error" class="aviso" role="alert">{{ error }}</p>
    </div>

    <div class="caja">
      <h2>⚡ Atajos</h2>
      <div class="chips">
        <button v-for="a in panel.atajos" :key="a.nombre" type="button" class="chip" @click="emit('atajo', a)">{{ iconoCategoria(a.categoria) }} {{ a.nombre }}</button>
      </div>
    </div>

    <Desplegable v-if="panel.ultimosMios.length" icono="🧾" titulo="Últimos gastos" abierto>
      <div v-for="u in panel.ultimosMios" :key="u.tabla + u.id" class="fila">
        <span class="nombre">{{ iconoCategoria(u.categoria) }} {{ u.nombre }}<span class="detalle">{{ diaMes(u.fecha) }} · {{ u.tipo === 'ingreso' ? 'Ingreso' : 'Gasto' }} · {{ u.medio }}</span></span>
        <span class="der">
          <span class="monto" :class="u.tipo === 'ingreso' ? 'bien' : ''">{{ u.tipo === 'ingreso' ? '+' : '−' }} {{ importe(u.monto, u.moneda) }}</span><br />
          <button type="button" class="borrar" :aria-label="`Borrar ${u.nombre}`" @click="borrar(u)">Borrar</button>
        </span>
      </div>
    </Desplegable>
  </div>
</template>

<style scoped>
.der { text-align: right; }
</style>
