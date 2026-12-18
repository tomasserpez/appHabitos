<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { proyeccionDeuda, sumarMes } from '../../gastos/logica.js'
import { diaMes, mesLargo, pesos } from '../../gastos/formato.js'
import { hoyISO } from '../../utils/fecha.js'

const gastos = useGastosStore()
const error = ref('')
const mensaje = ref('')
const abierto = ref('')
const tarjetaId = ref(gastos.db.Tarjetas[0]?.id ?? '')
const sueldoId = ref('')
const desde = ref(sumarMes(gastos.estado.mes, 1))
const sueldo = ref('')
const consumo = ref('')

const p = computed(() => proyeccionDeuda(gastos.db, hoyISO()))
const tarjeta = computed(() => gastos.db.Tarjetas.find((t) => t.id === tarjetaId.value))
const ingresosFijos = computed(() => gastos.db.Fijos.filter((f) => f.tipo === 'ingreso'))
const tope = computed(() => Math.max(1, p.value.deudaHoy, ...p.value.meses.map((m) => m.deuda)))
const mesesOpcion = computed(() => Array.from({ length: 12 }, (_, i) => sumarMes(gastos.estado.mes, i)))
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
const guardarSueldo = () => hacer('montoFijo', { id: sueldoId.value || ingresosFijos.value[0].id, desde: desde.value, monto: sueldo.value }, 'Sueldo actualizado.', () => { sueldo.value = '' })
const guardarConsumo = () => hacer('tarjeta', { id: tarjeta.value.id, plan: tarjeta.value.plan, consumoEstimado: consumo.value }, 'Proyección actualizada.')
</script>

<template>
  <div>
    <p v-if="!gastos.db.Tarjetas.length" class="chico">Primero agregá una tarjeta en la sección Tarjetas.</p>
    <template v-else>
      <section class="tarjeta-g">
        <h3>¿Qué hago si sobra plata?</h3>
        <label v-if="gastos.db.Tarjetas.length > 1" class="campo">Tarjeta
          <select v-model="tarjetaId"><option v-for="t in gastos.db.Tarjetas" :key="t.id" :value="t.id">{{ t.nombre }}</option></select>
        </label>
        <div class="chips">
          <button type="button" :class="{ sel: tarjeta?.plan === 'alcanza' }" :aria-pressed="tarjeta?.plan === 'alcanza'" @click="elegirPlan('alcanza')">La guardo</button>
          <button type="button" :class="{ sel: tarjeta?.plan === 'maximo' }" :aria-pressed="tarjeta?.plan === 'maximo'" @click="elegirPlan('maximo')">Adelanto cuotas</button>
        </div>
        <p class="chico">{{ tarjeta?.plan === 'maximo' ? 'Pagás de más y las cuotas quedan cubiertas.' : 'Pagás cada resumen. Las cuotas siguen hasta el final.' }}</p>
      </section>

      <section class="tarjeta-g">
        <p class="dato"><span>Deuda hoy</span><strong>{{ pesos(p.deudaHoy) }}</strong></p>
        <p class="dato"><span>Sin deuda en</span><strong :class="p.libre ? 'bien' : 'mal'">{{ p.libre ? mesLargo(p.libre) : 'Más de 3 años' }}</strong></p>
        <details>
          <summary>¿Cómo se calcula?</summary>
          <p class="chico">{{ p.sinAdelantar ? `Última cuota actual: ${mesLargo(p.sinAdelantar)}.` : 'No hay cuotas pendientes.' }}</p>
          <p class="chico">{{ Number(tarjeta?.consumoEstimado) ? 'Incluye compras nuevas.' : 'No incluye compras nuevas.' }}</p>
          <p v-if="p.interes" class="chico">Interés estimado: {{ pesos(p.interes) }}</p>
        </details>
      </section>

      <section class="tarjeta-g">
        <h3>Cómo baja</h3>
        <p class="leyenda"><span class="punto c1" />Cuotas <span class="punto c2" />Sin pagar</p>
        <div class="mesdeuda"><span class="cab"><span>Hoy</span><strong>{{ pesos(p.deudaHoy) }}</strong></span>
          <span class="pista"><span class="seg c1" :style="{ width: ancho(p.deudaHoy) }" /></span></div>
        <button v-for="m in p.meses" :key="m.mes" type="button" class="mesdeuda" :aria-expanded="abierto === m.mes" @click="abierto = abierto === m.mes ? '' : m.mes">
          <span class="cab"><span>{{ corto(m.mes) }}</span><strong>{{ m.deuda > 0 ? pesos(m.deuda) : '✓ sin deuda' }}</strong></span>
          <span class="pista">
            <span class="seg c1" :style="{ width: ancho(m.cuotas) }" />
            <span class="seg c2" :style="{ width: ancho(m.arrastre) }" />
          </span>
          <span v-if="abierto === m.mes" class="detalle">
            <span class="fila"><span>Ingresos del mes</span><span>{{ pesos(m.ingresos) }}</span></span>
            <span class="fila"><span>Pagado de deuda<small v-if="m.adelanto"> (incluye adelanto de {{ pesos(m.adelanto) }})</small></span><span>{{ pesos(m.pagado - m.servicios) }}</span></span>
            <span v-if="m.servicios" class="fila"><span>Servicios en tarjeta (no son deuda)</span><span>{{ pesos(m.servicios) }}</span></span>
            <span class="fila"><span>Cuotas que faltan</span><span>{{ pesos(m.cuotas) }}</span></span>
            <span class="fila"><span>Quedó sin pagar</span><span>{{ pesos(m.arrastre) }}</span></span>
            <span v-if="m.interes" class="fila"><span>Interés e IVA cobrado</span><span>{{ pesos(m.interes) }}</span></span>
            <span class="fila"><span>Plata que te queda libre</span><span>{{ pesos(m.sobrante) }}</span></span>
          </span>
        </button>
      </section>

      <section v-if="tarjeta?.plan === 'alcanza' && p.ahorro.length" class="tarjeta-g">
        <h3>Ahorro en {{ mesLargo(p.ahorro.at(-1).mes) }}: {{ pesos(p.ahorro.at(-1).total) }}</h3>
        <div v-for="a in p.ahorro" :key="a.mes" class="ahorro">
          <p class="cab"><span>{{ corto(a.mes) }}</span><strong>{{ pesos(a.total) }}</strong></p>
          <span v-if="a.total > 0" class="pista"><span class="seg ok" :style="{ width: `${(a.total / topeAhorro) * 100}%` }" /></span>
          <p class="chico">{{ a.delMes >= 1 ? `+ ${pesos(a.delMes)} este mes` : a.delMes <= -1 ? `− ${pesos(-a.delMes)} este mes` : 'Nada este mes' }}</p>
        </div>
        <p class="chico">Es una estimación: sin gastos extra.</p>
      </section>

      <section class="tarjeta-g">
        <p v-if="!p.cuotas.length" class="dato"><span>Cuotas</span><strong class="bien">No quedan</strong></p>
        <template v-else>
          <p class="dato"><span>Última cuota</span><strong>{{ mesLargo(p.cuotas.at(-1).ultima) }}</strong></p>
          <details>
            <summary>Ver mis cuotas ({{ p.cuotas.length }})</summary>
            <ul class="lista">
              <li v-for="c in p.cuotas" :key="c.nombre + c.tarjeta + c.ultima" class="fila">
                <span>{{ c.nombre }}<small class="medio"> · {{ c.tarjeta }} · termina {{ mesLargo(c.ultima) }} ({{ c.quedan === 1 ? 'queda 1 cuota' : `quedan ${c.quedan}` }})</small></span>
                <span>{{ pesos(c.valor) }}<small class="medio"> /mes</small></span>
              </li>
            </ul>
          </details>
        </template>
      </section>

      <section v-if="ingresosFijos.length" class="tarjeta-g">
        <h3>Cambió mi sueldo</h3>
        <form class="form" @submit.prevent="guardarSueldo">
          <label v-if="ingresosFijos.length > 1">Ingreso
            <select v-model="sueldoId"><option v-for="f in ingresosFijos" :key="f.id" :value="f.id">{{ f.nombre }}</option></select>
          </label>
          <label>Desde<select v-model="desde"><option v-for="m in mesesOpcion" :key="m" :value="m">{{ mesLargo(m) }}</option></select></label>
          <label>Monto nuevo<input v-model="sueldo" type="number" inputmode="decimal" min="0" step="any" placeholder="0" /></label>
          <button type="submit" :disabled="!(Number(sueldo) > 0)">Guardar</button>
        </form>
      </section>

      <section class="tarjeta-g">
        <h3>Compras con tarjeta</h3>
        <form class="form" @submit.prevent="guardarConsumo">
          <label>Gasto por mes en {{ tarjeta?.nombre }}
            <input v-model="consumo" type="number" inputmode="decimal" min="0" step="any" :placeholder="String(tarjeta?.consumoEstimado || 0)" />
          </label>
          <button type="submit" :disabled="consumo === ''">Guardar</button>
        </form>
      </section>

      <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </template>
  </div>
</template>

<style scoped>
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h3 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
.chico { color: var(--texto-suave); font-size: .85rem; margin: 4px 0; }
.dato { display: flex; justify-content: space-between; align-items: baseline; margin: 6px 0; }
.dato strong { font-size: 1.3rem; }
.bien { color: var(--ok); }
.mal, .error { color: var(--rosa); }
.mensaje { color: var(--ok); }
.chips { display: flex; gap: 8px; }
.chips button { flex: 1; padding: 10px; border: 0; border-radius: 10px; background: var(--panel); color: inherit; font: inherit; border: 1px solid var(--borde); }
.chips button.sel { background: var(--acento); font-weight: 600; }
.campo { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; font-size: .9rem; }
.campo select { font: inherit; font-size: 16px; padding: 10px; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); color: inherit; }
.leyenda { font-size: .8rem; color: var(--texto-suave); margin: 0 0 8px; }
.punto { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin: 0 4px 0 8px; }
.c1 { background: var(--cian); }
.c2 { background: var(--rosa); }
.ok { background: var(--ok); }
.mesdeuda { display: block; width: 100%; text-align: left; border: 0; border-top: 1px solid var(--borde); background: none; color: inherit; font: inherit; padding: 10px 0; }
.cab { display: flex; justify-content: space-between; margin: 0 0 6px; }
.pista { display: flex; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, .08); overflow: hidden; }
.pista .seg { display: block; height: 100%; }
.detalle { display: grid; gap: 6px; margin-top: 10px; font-size: .85rem; }
.fila { display: flex; justify-content: space-between; gap: 8px; }
.ahorro { border-top: 1px solid var(--borde); padding: 8px 0; }
.lista { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 10px; }
.medio { color: var(--texto-suave); }
summary { color: var(--acento-claro); padding: 6px 0; }
</style>
