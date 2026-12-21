<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { simularMes, sumarMes } from '../../gastos/logica.js'
import { diaMes, mesLargo, pesos } from '../../gastos/formato.js'
import Desplegable from './Desplegable.vue'
import { hoyISO } from '../../utils/fecha.js'

const gastos = useGastosStore()
const tarjetaId = ref(gastos.db.Tarjetas[0]?.id ?? '')
const entradas = reactive({}) // lo que el usuario escribió; lo que falta lo propone el cálculo
const error = ref('')
const mensaje = ref('')

const mes = computed(() => gastos.estado.mes)
/** Plata que queda para la tarjeta, antes de topar con lo que se debe. */
const queda = computed(() => (r.value ? r.value.sobranteAnterior + r.value.ingresos + r.value.aguinaldo - r.value.gastos - r.value.efectivo - r.value.otrasTarjetas : 0))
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
    <p v-if="!hayTarjetas" class="suave">Primero agregá una tarjeta en la sección Tarjetas.</p>
    <template v-else>
      <nav class="mes-nav">
        <button type="button" aria-label="Mes anterior" @click="gastos.irAMes(sumarMes(mes, -1))">‹</button>
        <h2>{{ mesLargo(mes) }}</h2>
        <button type="button" aria-label="Mes siguiente" @click="gastos.irAMes(sumarMes(mes, 1))">›</button>
      </nav>
      <label v-if="gastos.db.Tarjetas.length > 1" class="selector">Tarjeta
        <select v-model="tarjetaId"><option v-for="t in gastos.db.Tarjetas" :key="t.id" :value="t.id">{{ t.nombre }}</option></select>
      </label>
      <p v-if="calculo.error" class="aviso" role="alert">{{ calculo.error }}</p>

      <template v-if="r">
        <div class="caja respuesta">
          <h2>💳 ¿Cuánto puedo pagar de la tarjeta?</h2>
          <p class="dato"><span class="valor bien">{{ pesos(r.pagoMaximo) }}</span></p>
          <p v-if="r.faltante" class="aviso">Ojo: no te alcanza ni para el mínimo. Te faltan {{ pesos(r.faltante) }}.</p>
          <p v-else-if="r.sobra" class="exito">Pagás todo el resumen y todavía te sobran {{ pesos(r.sobra) }}.</p>
          <p v-else class="suave">Es lo máximo que te deja este mes, después de cubrir todo lo demás.</p>
        </div>

        <div class="caja">
          <h2>🧮 La cuenta, paso a paso</h2>
          <p class="suave">Podés cambiar los números marcados ✏️ para probar. Es solo una prueba: para cambiar tu sueldo de verdad, andá a Mi mes → Entra.</p>
          <label class="linea">✏️ Lo que cobrás de sueldo e ingresos<input :value="valorCampo('ingresos')" type="number" inputmode="decimal" min="0" step="any" placeholder="0" @input="entradas.ingresos = $event.target.value" /></label>
          <label class="linea">✏️ Aguinaldo<input :value="valorCampo('aguinaldo')" type="number" inputmode="decimal" min="0" step="any" placeholder="0" @input="entradas.aguinaldo = $event.target.value" /></label>
          <div v-if="r.sobranteAnterior" class="fila"><span class="nombre">➕ Te sobró del mes anterior</span><span class="monto bien">{{ pesos(r.sobranteAnterior) }}</span></div>
          <div class="fila"><span class="nombre">➖ Fijos y gastos del mes<span v-if="r.comidaPendiente" class="detalle">incluye {{ pesos(r.comidaPendiente) }} para comida</span></span><span class="monto mal">{{ pesos(r.gastos) }}</span></div>
          <label class="linea">✏️ Gastos extra de este mes<input :value="valorCampo('efectivo')" type="number" inputmode="decimal" min="0" step="any" placeholder="0" @input="entradas.efectivo = $event.target.value" /></label>
          <div v-if="r.otrasTarjetas" class="fila"><span class="nombre">➖ Pago de otras tarjetas</span><span class="monto mal">{{ pesos(r.otrasTarjetas) }}</span></div>
          <div class="fila total"><span class="nombre">🟰 Te queda para la tarjeta</span><span class="monto" :class="queda < 0 ? 'mal' : 'bien'">{{ pesos(queda) }}</span></div>
        </div>

        <div class="caja">
          <h2>🧾 Si pagás {{ pesos(r.pagoMaximo) }}</h2>
          <div class="fila"><span class="nombre">Resumen que vence {{ diaMes(r.vto) }}<span class="detalle">{{ r.real ? 'total real' : 'estimado' }}</span></span><span class="monto">{{ pesos(r.total) }}</span></div>
          <div class="fila"><span class="nombre">Queda sin pagar de este resumen</span><span class="monto" :class="r.pendiente ? 'mal' : 'bien'">{{ pesos(r.pendiente) }}</span></div>
          <div class="fila"><span class="nombre">Cuotas que todavía faltan</span><span class="monto">{{ pesos(r.cuotasPendientes) }}</span></div>
          <div class="fila total"><span class="nombre">💳 Deuda total que te queda</span><span class="monto" :class="r.deudaDespues ? 'mal' : 'bien'">{{ pesos(r.deudaDespues) }}</span></div>
          <p v-if="r.aguinaldo" class="suave">Sin el aguinaldo podrías pagar {{ pesos(r.pagoSinAguinaldo) }}.</p>
          <button type="button" class="btn" @click="usarComoPlan">Usar {{ pesos(r.pagoMaximo) }} como mi pago previsto</button>
          <p v-if="mensaje" class="exito" role="status">{{ mensaje }}</p>
          <p v-if="error" class="aviso" role="alert">{{ error }}</p>
        </div>

        <Desplegable v-if="r.proximo" icono="🔮" titulo="¿Y el resumen siguiente?">
          <p class="suave">Vence {{ diaMes(r.proximo.vto) }}. Es una estimación.</p>
          <div class="fila"><span class="nombre">Lo que quedó sin pagar</span><span class="monto">{{ pesos(r.pendiente) }}</span></div>
          <div class="fila"><span class="nombre">Interés e IVA<span class="detalle">aproximado</span></span><span class="monto">{{ pesos(r.interes) }}</span></div>
          <div class="fila"><span class="nombre">Cuotas</span><span class="monto">{{ pesos(r.proximo.cuotas) }}</span></div>
          <label class="linea">✏️ Compras nuevas con tarjeta<input :value="valorCampo('consumoTarjeta')" type="number" inputmode="decimal" min="0" step="any" placeholder="0" @input="entradas.consumoTarjeta = $event.target.value" /></label>
          <div class="fila total"><span class="nombre">Total estimado</span><span class="monto">{{ pesos(r.proximo.total) }}</span></div>
        </Desplegable>
      </template>
    </template>
  </div>
</template>

<style scoped>
.respuesta .valor { font-size: 2.4rem; font-weight: 800; text-shadow: 0 0 16px var(--acento); }
.selector { display: grid; gap: 6px; margin-bottom: 12px; font-size: .9rem; color: var(--texto-suave); }
.selector select, .linea input { padding: 12px; font: inherit; border-radius: 12px; border: 1px solid var(--borde); background: var(--panel-solida); color: inherit; }
.linea { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--borde); }
.linea input { width: 9.5rem; text-align: right; font-weight: 700; }
.total { font-weight: 800; }
.btn { margin-top: 12px; }
</style>
