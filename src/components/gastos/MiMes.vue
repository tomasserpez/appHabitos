<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { misGastos, sumarMes } from '../../gastos/logica.js'
import { resumenMesSimple } from '../../gastos/modo.js'
import { diaMes, importe, mesLargo, pesos } from '../../gastos/formato.js'

const gastos = useGastosStore()
const error = ref('')

const f = computed(() => gastos.estado.flujo)
const mes = computed(() => gastos.estado.mes)
const lista = computed(() => misGastos(gastos.db, mes.value))
const simple = computed(() => resumenMesSimple(f.value))
const disponible = computed(() => (gastos.avanzado ? f.value.disponible : simple.value.disponible))
const filasFlujo = computed(() => (gastos.avanzado ? [
  ['Sobrante del mes anterior', f.value.sobranteAnterior],
  ['Ingresos cobrados', f.value.ingresosCobrados],
  ['Ingresos por cobrar', f.value.ingresosPendientes],
  ['Gastado (sin tarjeta)', -f.value.gastado],
  ['Fijos por pagar', -f.value.fijosPendientes],
  ['Comida por gastar', -f.value.comidaPendiente],
  ['Pago de tarjetas', -f.value.pagoTarjetas]
] : simple.value.filas))

function mover(n) { gastos.irAMes(sumarMes(mes.value, n)) }

async function borrar(g) {
  error.value = ''
  if (!window.confirm(`¿Borrar «${g.nombre}»?`)) return
  try {
    await gastos.cambiar('borrar', { tabla: g.tabla, id: g.id })
  } catch (e) {
    error.value = e.message
  }
}
</script>

<template>
  <div>
    <nav class="mes">
      <button type="button" aria-label="Mes anterior" @click="mover(-1)">‹</button>
      <h2>{{ mesLargo(mes) }}</h2>
      <button type="button" aria-label="Mes siguiente" @click="mover(1)">›</button>
    </nav>

    <section class="tarjeta-g">
      <h3>Plata disponible</h3>
      <p class="grande" :class="{ neg: disponible < 0 }">{{ pesos(disponible) }}</p>
      <ul class="lista">
        <li v-for="[texto, valor] in filasFlujo" :key="texto" class="fila">
          <span>{{ texto }}</span><span :class="{ neg: valor < 0 }">{{ pesos(valor) }}</span>
        </li>
      </ul>
    </section>

    <section v-if="f.categorias.length" class="tarjeta-g">
      <h3>Gastado por categoría</h3>
      <ul class="lista">
        <li v-for="c in f.categorias" :key="c.nombre" class="fila"><span>{{ c.nombre }}</span><span>{{ pesos(c.monto) }}</span></li>
      </ul>
    </section>

    <section class="tarjeta-g">
      <h3>Lo que cargaste</h3>
      <p v-if="!lista.length" class="chico">Nada cargado este mes.</p>
      <ul class="lista">
        <li v-for="g in lista" :key="g.tabla + g.id" class="fila">
          <span>{{ diaMes(g.fecha) }} · {{ g.nombre }}<small v-if="g.cuotas > 1"> ({{ g.cuotas }} cuotas)</small><small class="medio"> · {{ g.medio }}</small></span>
          <span class="der">
            <span :class="g.tipo === 'ingreso' ? 'ingreso' : ''">{{ g.tipo === 'ingreso' ? '+' : '' }}{{ importe(g.monto, g.moneda) }}</span>
            <button type="button" class="borrar" :aria-label="`Borrar ${g.nombre}`" @click="borrar(g)">✕</button>
          </span>
        </li>
      </ul>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>
  </div>
</template>

<style scoped>
.mes { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.mes h2 { margin: 0; font-size: 1.1rem; text-transform: capitalize; }
.mes button { border: 0; background: var(--panel); color: inherit; font-size: 1.4rem; width: 44px; height: 44px; border-radius: 12px; }
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h3 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
.grande { margin: 0 0 8px; font-size: 1.8rem; font-weight: 700; text-shadow: 0 0 12px var(--acento); }
.chico { color: var(--texto-suave); font-size: .9rem; margin: 4px 0; }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fila { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: .92rem; }
.der { display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.medio { color: var(--texto-suave); }
.neg, .error { color: var(--rosa); }
.ingreso { color: var(--ok); }
.borrar { border: 0; background: none; color: var(--texto-suave); font-size: 1rem; padding: 8px; }
</style>
