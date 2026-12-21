<script setup>
import { computed, reactive, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { sumarMes as mesMas } from '../../gastos/logica.js'
import { resumenMesSimple } from '../../gastos/modo.js'
import { diaMes, iconoCategoria, importe, mesLargo, pesos } from '../../gastos/formato.js'
import Desplegable from './Desplegable.vue'

const gastos = useGastosStore()
const error = ref('')
const mensaje = ref('')
const editando = ref('') // id del ingreso fijo que se está cambiando
const cambio = reactive({ monto: '', moneda: 'ARS', soloEsteMes: false })

const f = computed(() => gastos.estado.flujo)
const mes = computed(() => gastos.estado.mes)
const simple = computed(() => resumenMesSimple(f.value))
const disponible = computed(() => (gastos.avanzado ? f.value.disponible : simple.value.disponible))
const lista = computed(() => f.value.misGastos)
const nombreMedio = (medio) => gastos.db.Tarjetas.find((t) => t.id === medio)?.nombre ?? medio

/** Filas de la cuenta de «Plata disponible»: lo que entra suma, lo que sale resta. */
const cuenta = computed(() => (gastos.avanzado ? [
  ['Sobrante del mes anterior', f.value.sobranteAnterior],
  ['Ingresos cobrados', f.value.ingresosCobrados],
  ['Ingresos por cobrar', f.value.ingresosPendientes],
  ['Gastado (sin tarjeta)', -f.value.gastado],
  ['Fijos por pagar', -f.value.fijosPendientes],
  ['Comida por gastar', -f.value.comidaPendiente],
  ['Pago de tarjetas', -f.value.pagoTarjetas]
] : simple.value.filas))
const filasSale = computed(() => cuenta.value.filter(([, v]) => v < 0).map(([t, v]) => [t, -v]))

/** Ingresos fijos que rigen este mes (sueldo, aguinaldo...), con su estado de cobro. */
const ingresos = computed(() => gastos.estado.fijos.filter((x) => x.tipo === 'ingreso' && x.activo === 'SI' && (!x.soloMes || x.soloMes === mes.value)))
const otrosIngresos = computed(() => lista.value.filter((g) => g.tipo === 'ingreso' && !gastos.db.Movimientos.find((m) => m.id === g.id)?.fijoId))
const totalFijos = computed(() => f.value.fijosLista.reduce((s, x) => s + (x.pagado ?? x.pesos), 0))
const totalSubs = computed(() => f.value.suscripciones.reduce((s, x) => s + (x.pagado ?? x.pesos), 0))

function mover(n) { gastos.irAMes(mesMas(mes.value, n)) }
function abrirCambio(x) {
  editando.value = x.id
  Object.assign(cambio, { monto: x.monto || '', moneda: x.moneda, soloEsteMes: false })
  mensaje.value = ''
  error.value = ''
}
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
const guardarCambio = (x) => hacer('montoFijo', { id: x.id, monto: cambio.monto, moneda: cambio.moneda, soloEsteMes: cambio.soloEsteMes, desde: mes.value }, 'Listo, el monto se actualizó.', () => { editando.value = '' })
function deshacerCobro(x) {
  const m = gastos.db.Movimientos.find((k) => k.fijoId === x.id && k.tipo === 'ingreso' && k.mes === mes.value)
  if (!m || !window.confirm(`¿Deshacer el cobro de «${x.nombre}»? Después podés cambiar el monto y registrarlo de nuevo desde Hoy.`)) return
  hacer('borrar', { tabla: 'Movimientos', id: m.id }, 'Cobro deshecho.')
}
async function borrar(g) {
  if (!window.confirm(`¿Borrar «${g.nombre}»?`)) return
  hacer('borrar', { tabla: g.tabla, id: g.id }, 'Borrado.')
}
</script>

<template>
  <div>
    <nav class="mes-nav">
      <button type="button" aria-label="Mes anterior" @click="mover(-1)">‹</button>
      <h2>{{ mesLargo(mes) }}</h2>
      <button type="button" aria-label="Mes siguiente" @click="mover(1)">›</button>
    </nav>
    <p v-if="mensaje" class="exito" role="status">{{ mensaje }}</p>
    <p v-if="error" class="aviso" role="alert">{{ error }}</p>

    <div class="caja">
      <p class="dato">
        <span class="icono">💰</span>
        <span>
          <span class="etiqueta">Plata disponible</span><br />
          <span class="valor" :class="disponible < 0 ? 'mal' : 'bien'">{{ pesos(disponible) }}</span>
        </span>
      </p>
      <p class="suave">Lo que te queda en el mes después de pagar todo lo previsto.</p>
      <Desplegable plano titulo="¿Cómo se calcula?">
        <div v-for="[texto, valor] in cuenta" :key="texto" class="fila">
          <span class="nombre">{{ texto }}</span>
          <span class="monto" :class="valor < 0 ? 'mal' : ''">{{ pesos(valor) }}</span>
        </div>
        <div class="fila"><span class="nombre">Te queda</span><span class="monto" :class="disponible < 0 ? 'mal' : 'bien'">{{ pesos(disponible) }}</span></div>
      </Desplegable>
    </div>

    <div v-if="gastos.avanzado && f.tarjetas.length" class="caja">
      <div v-for="t in f.tarjetas" :key="t.id" class="fila">
        <span class="nombre">💳 {{ t.nombre }}<span class="detalle">Vence {{ diaMes(t.vto) }} · {{ t.real ? 'total real' : 'estimado' }}<template v-if="t.pagado"> · ya pagaste {{ pesos(t.pagado) }}</template></span></span>
        <span class="monto">{{ pesos(t.pago) }}</span>
      </div>
    </div>

    <Desplegable icono="🧾" :titulo="`Mis gastos (${lista.filter((g) => g.tipo !== 'ingreso').length})`">
      <p v-if="!lista.length" class="suave">Nada cargado este mes.</p>
      <div v-for="g in lista" :key="g.tabla + g.id" class="fila">
        <span class="nombre">{{ iconoCategoria(g.categoria) }} {{ g.nombre }}<small v-if="g.cuotas > 1"> ({{ g.cuotas }} cuotas)</small>
          <span class="detalle">{{ diaMes(g.fecha) }} · {{ g.tipo === 'ingreso' ? 'Ingreso' : 'Gasto' }} · {{ g.medio }}</span></span>
        <span class="der">
          <span class="monto" :class="g.tipo === 'ingreso' ? 'bien' : ''">{{ g.tipo === 'ingreso' ? '+' : '−' }} {{ importe(g.monto, g.moneda) }}</span><br />
          <button type="button" class="borrar" :aria-label="`Borrar ${g.nombre}`" @click="borrar(g)">Borrar</button>
        </span>
      </div>
    </Desplegable>

    <Desplegable icono="💰" titulo="Entra" :abierto="ingresos.length > 0">
      <p class="suave">Tocá «Cambiar» si cobrás un monto distinto al previsto (más, menos o un aguinaldo diferente).</p>
      <div v-for="x in ingresos" :key="x.id" class="ingreso">
        <div class="fila">
          <span class="nombre">{{ x.nombre }}<span class="detalle">{{ x.registrado ? '✅ cobrado' : 'por cobrar' }}<template v-if="x.proximoCambio"> · desde {{ mesLargo(x.proximoCambio.desde) }}: {{ importe(x.proximoCambio.monto, x.proximoCambio.moneda) }}</template></span></span>
          <span class="monto bien">{{ x.monto ? importe(x.registrado ? x.registrado.monto : x.monto, x.registrado ? x.registrado.moneda : x.moneda) : 'Sin monto' }}</span>
        </div>
        <div v-if="editando !== x.id" class="chips">
          <button v-if="!x.registrado" type="button" class="chip-chico" @click="abrirCambio(x)">✏️ Cambiar monto</button>
          <button v-else type="button" class="chip-chico" @click="deshacerCobro(x)">↩️ Deshacer cobro</button>
        </div>
        <form v-else class="formu" @submit.prevent="guardarCambio(x)">
          <label>¿Cuánto cobrás en {{ mesLargo(mes) }}?
            <input v-model="cambio.monto" type="number" inputmode="decimal" min="0" step="any" />
          </label>
          <div class="chips">
            <button type="button" class="chip" :class="{ sel: cambio.soloEsteMes }" @click="cambio.soloEsteMes = true">Solo en {{ mesLargo(mes) }}</button>
            <button type="button" class="chip" :class="{ sel: !cambio.soloEsteMes }" @click="cambio.soloEsteMes = false">Desde {{ mesLargo(mes) }} en adelante</button>
          </div>
          <button type="submit" class="btn" :disabled="cambio.monto === ''">Guardar</button>
          <button type="button" class="btn sec" @click="editando = ''">Cancelar</button>
        </form>
      </div>
      <h3 v-if="otrosIngresos.length" class="sub">Otros ingresos cargados</h3>
      <div v-for="g in otrosIngresos" :key="g.id" class="fila">
        <span class="nombre">{{ g.nombre }}<span class="detalle">{{ diaMes(g.fecha) }}</span></span>
        <span class="monto bien">+ {{ importe(g.monto, g.moneda) }}</span>
      </div>
      <p v-if="!ingresos.length && !otrosIngresos.length" class="suave">No hay ingresos previstos este mes.</p>
    </Desplegable>

    <Desplegable icono="📤" titulo="Sale">
      <div v-for="[texto, valor] in filasSale" :key="texto" class="fila"><span class="nombre">{{ texto }}</span><span class="monto mal">{{ pesos(valor) }}</span></div>
      <p v-if="!filasSale.length" class="suave">No hay salidas previstas.</p>
    </Desplegable>

    <Desplegable icono="🏠" titulo="Gastos fijos" :resumen="pesos(totalFijos)">
      <p v-if="!f.fijosLista.length" class="suave">No hay gastos fijos este mes.</p>
      <div v-for="x in f.fijosLista" :key="x.id" class="fila">
        <span class="nombre">{{ x.pagado !== null ? '✅' : '⏳' }} {{ x.nombre }}<span class="detalle">{{ x.pagado !== null ? 'pagado' : 'por pagar' }}</span></span>
        <span class="monto">{{ pesos(x.pagado ?? x.pesos) }}</span>
      </div>
    </Desplegable>

    <Desplegable icono="📺" titulo="Suscripciones" :resumen="pesos(totalSubs)">
      <p v-if="!f.suscripciones.length" class="suave">No hay suscripciones con tarjeta.</p>
      <div v-for="x in f.suscripciones" :key="x.id" class="fila">
        <span class="nombre">{{ x.pagado !== null ? '✅' : '⏳' }} {{ x.nombre }}<span class="detalle">{{ x.pagado !== null ? 'pagado' : 'por pagar' }} · {{ nombreMedio(x.medio) }}</span></span>
        <span class="monto">{{ pesos(x.pagado ?? x.pesos) }}</span>
      </div>
    </Desplegable>

    <Desplegable icono="🍎" titulo="Mi margen">
      <p class="suave">Plata para comida y gastos del día a día.</p>
      <div class="fila"><span class="nombre">Reservado</span><span class="monto">{{ pesos(f.comidaGastada + f.comidaPendiente) }}</span></div>
      <div class="fila"><span class="nombre">Ya gastado</span><span class="monto">{{ pesos(f.comidaGastada) }}</span></div>
      <div class="fila"><span class="nombre">Te queda</span><span class="monto bien">{{ pesos(f.comidaPendiente) }}</span></div>
    </Desplegable>

    <Desplegable icono="📊" titulo="En qué se fue">
      <p v-if="!f.categorias.length" class="suave">Todavía no hay gastos este mes.</p>
      <div v-for="c in f.categorias" :key="c.nombre" class="fila"><span class="nombre">{{ iconoCategoria(c.nombre) }} {{ c.nombre }}</span><span class="monto">{{ pesos(c.monto) }}</span></div>
    </Desplegable>
  </div>
</template>

<style scoped>
.der { text-align: right; }
.ingreso { padding-bottom: 6px; border-top: 1px solid var(--borde); }
.ingreso:first-of-type { border-top: 0; }
.sub { margin: 12px 0 0; font-size: .9rem; color: var(--acento-claro); }
.formu { display: grid; gap: 10px; margin: 6px 0 12px; }
.formu label { display: grid; gap: 6px; font-size: .9rem; color: var(--texto-suave); }
.formu input { padding: 14px; font-size: 1.2rem; border-radius: 12px; border: 1px solid var(--borde); background: var(--panel-solida); color: inherit; }
small { color: var(--texto-suave); }
</style>
