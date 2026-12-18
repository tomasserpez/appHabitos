<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { simularMes, sumarMes } from '../../gastos/logica.js'
import { diaMes, mesLargo, pesos } from '../../gastos/formato.js'
import { hoyISO } from '../../utils/fecha.js'

const gastos = useGastosStore()
const tarjetaId = ref(gastos.db.Tarjetas[0]?.id ?? '')
const entradas = reactive({}) // lo que el usuario escribió; lo que falta lo propone el cálculo
const error = ref('')
const mensaje = ref('')

const mes = computed(() => gastos.estado.mes)
const hayTarjetas = computed(() => gastos.db.Tarjetas.length > 0)

/** Resultado de la simulación con lo escrito, o el error de la lógica. */
const calculo = computed(() => {
  if (!tarjetaId.value) return { r: null, error: '' }
  try {
    return { r: simularMes(gastos.db, tarjetaId.value, mes.value, { ...entradas }, hoyISO()), error: '' }
  } catch (e) {
    return { r: null, error: e.message }
  }
})
const r = computed(() => calculo.value.r)

const CAMPOS = [
  ['ingresos', 'Ingresos del mes, sin aguinaldo'],
  ['aguinaldo', 'Aguinaldo (va entero a la tarjeta)'],
  ['efectivo', 'Gastos del mes sin tarjeta, además de los fijos'],
  ['consumoTarjeta', 'Compras nuevas con tarjeta este mes']
]
const valorCampo = (clave) => (entradas[clave] !== undefined ? entradas[clave] : r.value ? Math.round(r.value[clave]) : '')

watch([tarjetaId, mes], () => { for (const k of Object.keys(entradas)) delete entradas[k] })

async function usarComoPlan() {
  error.value = ''
  mensaje.value = ''
  try {
    await gastos.cambiar('planResumen', { tarjeta: r.value.tarjeta, periodo: r.value.mes, plan: r.value.pagoMaximo })
    mensaje.value = 'Pago previsto guardado.'
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <div>
    <p v-if="!hayTarjetas" class="chico">Primero agregá una tarjeta en la sección Tarjetas.</p>
    <template v-else>
      <nav class="mes">
        <button type="button" aria-label="Mes anterior" @click="gastos.irAMes(sumarMes(mes, -1))">‹</button>
        <h2>{{ mesLargo(mes) }}</h2>
        <button type="button" aria-label="Mes siguiente" @click="gastos.irAMes(sumarMes(mes, 1))">›</button>
      </nav>

      <section class="tarjeta-g">
        <h3>¿Cuánto puedo pagar?</h3>
        <form class="form" @submit.prevent>
          <label>Tarjeta
            <select v-model="tarjetaId"><option v-for="t in gastos.db.Tarjetas" :key="t.id" :value="t.id">{{ t.nombre }}</option></select>
          </label>
          <label v-for="[clave, texto] in CAMPOS" :key="clave">{{ texto }}
            <input :value="valorCampo(clave)" type="number" inputmode="decimal" min="0" step="any" placeholder="0"
              @input="entradas[clave] = $event.target.value" />
          </label>
        </form>
        <p v-if="calculo.error" class="error" role="alert">{{ calculo.error }}</p>
      </section>

      <template v-if="r">
        <section class="tarjeta-g">
          <h3>Máximo que podés pagar</h3>
          <p class="grande">{{ pesos(r.pagoMaximo) }}</p>
          <ul class="lista">
            <li class="fila"><span>Ingresos + aguinaldo</span><span>{{ pesos(r.ingresos + r.aguinaldo) }}</span></li>
            <li v-if="r.sobranteAnterior" class="fila"><span>Viene del mes anterior</span><span>{{ pesos(r.sobranteAnterior) }}</span></li>
            <li class="fila"><span>Fijos y gastos sin tarjeta<small v-if="r.comidaPendiente" class="medio"> (incluye {{ pesos(r.comidaPendiente) }} para el día a día)</small></span><span>{{ pesos(-(r.gastos + r.efectivo)) }}</span></li>
            <li class="fila"><span>Otras tarjetas</span><span>{{ pesos(-r.otrasTarjetas) }}</span></li>
            <li class="fila"><span>Resumen que vence {{ diaMes(r.vto) }}<small class="medio"> ({{ r.real ? 'total real' : 'estimado' }})</small></span><span>{{ pesos(r.total) }}</span></li>
            <li v-if="r.aguinaldo" class="fila"><span>Pago posible antes del aguinaldo</span><span>{{ pesos(r.pagoSinAguinaldo) }}</span></li>
            <li v-if="r.sobra" class="fila bien"><span>Te sobra después de pagar</span><span>{{ pesos(r.sobra) }}</span></li>
            <li v-if="r.faltante" class="fila mal"><span>Te falta para cubrir el mes</span><span>{{ pesos(r.faltante) }}</span></li>
          </ul>
        </section>

        <section class="tarjeta-g">
          <h3>Lo que queda debiendo</h3>
          <ul class="lista">
            <li class="fila" :class="r.pendiente ? 'mal' : 'bien'"><span>Sin pagar de este resumen</span><span>{{ pesos(r.pendiente) }}</span></li>
            <li class="fila"><span>Cuotas de los meses siguientes</span><span>{{ pesos(r.cuotasPendientes) }}</span></li>
            <li class="fila"><span>Deuda después de pagar<small class="medio"> (sin compras nuevas)</small></span><span>{{ pesos(r.deudaDespues) }}</span></li>
          </ul>
          <template v-if="r.proximo">
            <h3 class="sub">Próximo resumen · vence {{ diaMes(r.proximo.vto) }}</h3>
            <ul class="lista">
              <li class="fila"><span>Saldo arrastrado</span><span>{{ pesos(r.pendiente) }}</span></li>
              <li class="fila"><span>Interés e IVA<small class="medio"> (aproximado)</small></span><span>{{ pesos(r.interes) }}</span></li>
              <li class="fila"><span>Cuotas</span><span>{{ pesos(r.proximo.cuotas) }}</span></li>
              <li class="fila"><span>Compras nuevas<small class="medio"> (estimado)</small></span><span>{{ pesos(r.consumoTarjeta) }}</span></li>
              <li class="fila total"><span>Total estimado</span><span>{{ pesos(r.proximo.total) }}</span></li>
            </ul>
          </template>
          <button type="button" class="usar" @click="usarComoPlan">Usar {{ pesos(r.pagoMaximo) }} como pago previsto</button>
          <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>
.mes { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.mes h2 { margin: 0; font-size: 1.1rem; text-transform: capitalize; }
.mes button { border: 0; background: var(--panel); color: inherit; font-size: 1.4rem; width: 44px; height: 44px; border-radius: 12px; }
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h3 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
h3.sub { margin-top: 14px; }
.grande { margin: 0 0 8px; font-size: 1.8rem; font-weight: 700; text-shadow: 0 0 12px var(--acento); }
.chico { color: var(--texto-suave); }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fila { display: flex; justify-content: space-between; gap: 8px; font-size: .92rem; }
.total { font-weight: 700; border-top: 1px solid var(--borde); padding-top: 8px; }
.medio { color: var(--texto-suave); }
.bien { color: var(--ok); }
.mal, .error { color: var(--rosa); }
.mensaje { color: var(--ok); }
.usar { width: 100%; margin-top: 12px; padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; }
</style>
