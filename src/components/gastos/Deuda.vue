<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { proyeccionDeuda } from '../../gastos/logica.js'
import { diaMes, mesLargo, pesos } from '../../gastos/formato.js'
import { hoyISO } from '../../utils/fecha.js'
import Desplegable from './Desplegable.vue'

const gastos = useGastosStore()
const error = ref('')
const mensaje = ref('')
const abierto = ref('')
const tarjetaId = ref(gastos.db.Tarjetas[0]?.id ?? '')
const consumo = ref('')

const p = computed(() => proyeccionDeuda(gastos.db, hoyISO()))
const tarjeta = computed(() => gastos.db.Tarjetas.find((t) => t.id === tarjetaId.value))
const tope = computed(() => Math.max(1, p.value.deudaHoy, ...p.value.meses.map((m) => m.deuda)))
const corto = (ym) => mesLargo(ym).slice(0, 3) + ' ' + ym.slice(2, 4)
const ancho = (v) => `${Math.max(0, (v / tope.value) * 100)}%`
const topeAhorro = computed(() => Math.max(1, ...p.value.ahorro.map((x) => x.total)))

async function hacer(accion, datos, texto, despues) {
  error.value = ''
  mensaje.value = ''
  try {
    await gastos.cambiar(accion, datos)
    mensaje.value = texto
    despues?.()
  } catch (e) {
    error.value = e.message
  }
}
const elegirPlan = (plan) => hacer('tarjeta', { id: tarjeta.value.id, plan, consumoEstimado: tarjeta.value.consumoEstimado }, 'Plan guardado.')
const guardarConsumo = () => hacer('tarjeta', { id: tarjeta.value.id, plan: tarjeta.value.plan, consumoEstimado: consumo.value }, 'Proyección actualizada.')
</script>

<template>
  <div>
    <p v-if="!gastos.db.Tarjetas.length" class="suave">Primero agregá una tarjeta en la sección Tarjetas.</p>
    <template v-else>
      <div class="caja">
        <p class="dato">
          <span class="icono">💳</span>
          <span><span class="etiqueta">Deuda hoy</span><br /><span class="valor">{{ pesos(p.deudaHoy) }}</span></span>
        </p>
        <p class="dato">
          <span class="icono">🏁</span>
          <span><span class="etiqueta">Sin deuda en</span><br /><span class="valor" :class="p.libre ? 'bien' : 'mal'">{{ p.libre ? mesLargo(p.libre) : 'Más de 3 años' }}</span></span>
        </p>
        <Desplegable plano titulo="¿Cómo se calcula?">
          <p class="suave">{{ p.sinAdelantar ? `Última cuota actual: ${mesLargo(p.sinAdelantar)}.` : 'No hay cuotas pendientes.' }}</p>
          <p class="suave">{{ Number(tarjeta?.consumoEstimado) ? 'Incluye compras nuevas.' : 'No incluye compras nuevas.' }}</p>
          <p v-if="p.interes" class="suave">Interés estimado: {{ pesos(p.interes) }}</p>
        </Desplegable>
      </div>

      <div class="caja">
        <h2>🙋 ¿Qué hago si sobra plata?</h2>
        <label v-if="gastos.db.Tarjetas.length > 1" class="campo">Tarjeta
          <select v-model="tarjetaId"><option v-for="t in gastos.db.Tarjetas" :key="t.id" :value="t.id">{{ t.nombre }}</option></select>
        </label>
        <div class="chips">
          <button type="button" class="chip" :class="{ sel: tarjeta?.plan === 'alcanza' }" :aria-pressed="tarjeta?.plan === 'alcanza'" @click="elegirPlan('alcanza')">🐷 La guardo</button>
          <button type="button" class="chip" :class="{ sel: tarjeta?.plan === 'maximo' }" :aria-pressed="tarjeta?.plan === 'maximo'" @click="elegirPlan('maximo')">🚀 Adelanto cuotas</button>
        </div>
        <p class="suave">{{ tarjeta?.plan === 'maximo' ? 'Pagás de más y las cuotas quedan cubiertas.' : 'Pagás cada resumen. Las cuotas siguen hasta el final.' }}</p>
      </div>

      <div class="caja">
        <h2>📉 Cómo baja</h2>
        <p class="leyenda"><span class="punto c1" />Cuotas <span class="punto c2" />Sin pagar</p>
        <div class="mesdeuda"><span class="cab"><span>Hoy</span><strong>{{ pesos(p.deudaHoy) }}</strong></span>
          <span class="pista"><span class="seg c1" :style="{ width: ancho(p.deudaHoy) }" /></span></div>
        <button v-for="m in p.meses" :key="m.mes" type="button" class="mesdeuda" :aria-expanded="abierto === m.mes" @click="abierto = abierto === m.mes ? '' : m.mes">
          <span class="cab"><span>{{ corto(m.mes) }}</span><strong>{{ m.deuda > 0 ? pesos(m.deuda) : '✓ sin deuda' }}</strong></span>
          <span class="pista">
            <span class="seg c1" :style="{ width: ancho(m.cuotas) }" />
            <span class="seg c2" :style="{ width: ancho(m.arrastre) }" />
          </span>
          <span v-if="abierto === m.mes" class="detalle-mes">
            <span class="fila"><span>Ingresos del mes</span><span>{{ pesos(m.ingresos) }}</span></span>
            <span class="fila"><span>Pagado de deuda<small v-if="m.adelanto"> (incluye adelanto de {{ pesos(m.adelanto) }})</small></span><span>{{ pesos(m.pagado - m.servicios) }}</span></span>
            <span v-if="m.servicios" class="fila"><span>Servicios en tarjeta (no son deuda)</span><span>{{ pesos(m.servicios) }}</span></span>
            <span class="fila"><span>Cuotas que faltan</span><span>{{ pesos(m.cuotas) }}</span></span>
            <span class="fila"><span>Quedó sin pagar</span><span>{{ pesos(m.arrastre) }}</span></span>
            <span v-if="m.interes" class="fila"><span>Interés e IVA cobrado</span><span>{{ pesos(m.interes) }}</span></span>
            <span class="fila"><span>Plata que te queda libre</span><span>{{ pesos(m.sobrante) }}</span></span>
          </span>
        </button>
      </div>

      <div v-if="tarjeta?.plan === 'alcanza' && p.ahorro.length" class="caja">
        <h2>🐷 Ahorro en {{ mesLargo(p.ahorro.at(-1).mes) }}: {{ pesos(p.ahorro.at(-1).total) }}</h2>
        <div v-for="a in p.ahorro" :key="a.mes" class="ahorro">
          <p class="cab"><span>{{ corto(a.mes) }}</span><strong>{{ pesos(a.total) }}</strong></p>
          <span v-if="a.total > 0" class="pista"><span class="seg ok" :style="{ width: `${(a.total / topeAhorro) * 100}%` }" /></span>
          <p class="suave">{{ a.delMes >= 1 ? `+ ${pesos(a.delMes)} este mes` : a.delMes <= -1 ? `− ${pesos(-a.delMes)} este mes` : 'Nada este mes' }}</p>
        </div>
        <p class="suave">Es una estimación: sin gastos extra.</p>
      </div>

      <div class="caja">
        <p v-if="!p.cuotas.length" class="dato"><span class="icono">🏁</span><span><span class="etiqueta">Cuotas</span><br /><span class="valor bien">No quedan</span></span></p>
        <template v-else>
          <p class="dato">
            <span class="icono">🏁</span>
            <span><span class="etiqueta">Última cuota</span><br /><span class="valor">{{ mesLargo(p.cuotas.at(-1).ultima) }}</span></span>
          </p>
          <Desplegable plano icono="📋" :titulo="`Ver mis cuotas (${p.cuotas.length})`">
            <div v-for="c in p.cuotas" :key="c.nombre + c.tarjeta + c.ultima" class="fila">
              <span class="nombre">{{ c.nombre }}<span class="detalle">{{ c.tarjeta }} · termina {{ mesLargo(c.ultima) }} ({{ c.quedan === 1 ? 'queda 1 cuota' : `quedan ${c.quedan}` }})</span></span>
              <span class="monto">{{ pesos(c.valor) }}<small> /mes</small></span>
            </div>
          </Desplegable>
        </template>
      </div>

      <Desplegable icono="🛍️" titulo="Compras con tarjeta">
        <form class="formu" @submit.prevent="guardarConsumo">
          <label>Gasto por mes en {{ tarjeta?.nombre }}
            <input v-model="consumo" type="number" inputmode="decimal" min="0" step="any" :placeholder="String(tarjeta?.consumoEstimado || 0)" />
          </label>
          <button type="submit" class="btn" :disabled="consumo === ''">Guardar</button>
        </form>
      </Desplegable>

      <p v-if="mensaje" class="exito" role="status">{{ mensaje }}</p>
      <p v-if="error" class="aviso" role="alert">{{ error }}</p>
    </template>
  </div>
</template>

<style scoped>
.campo { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; font-size: .9rem; }
.campo select, .formu input { font: inherit; font-size: 16px; padding: 12px; border-radius: 12px; border: 1px solid var(--borde); background: var(--panel-solida); color: inherit; }
.formu { display: grid; gap: 10px; }
.formu label { display: grid; gap: 6px; font-size: .9rem; color: var(--texto-suave); }
.leyenda { font-size: .8rem; color: var(--texto-suave); margin: 0 0 8px; }
.punto { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin: 0 4px 0 8px; }
.c1 { background: var(--cian); }
.c2 { background: var(--rosa); }
.ok { background: var(--ok); }
.mesdeuda { display: block; width: 100%; text-align: left; border: 0; border-top: 1px solid var(--borde); background: none; color: inherit; font: inherit; padding: 10px 0; }
.cab { display: flex; justify-content: space-between; margin: 0 0 6px; }
.pista { display: flex; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, .08); overflow: hidden; }
.pista .seg { display: block; height: 100%; }
.detalle-mes { display: grid; gap: 6px; margin-top: 10px; font-size: .85rem; }
.detalle-mes .fila { border: 0; padding: 0; }
.ahorro { border-top: 1px solid var(--borde); padding: 8px 0; }
small { color: var(--texto-suave); }
</style>
