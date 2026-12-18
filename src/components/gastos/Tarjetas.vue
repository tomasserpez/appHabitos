<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { cuotasPorPagar } from '../../gastos/logica.js'
import { diaMes, mesLargo, pesos } from '../../gastos/formato.js'
import { hoyISO } from '../../utils/fecha.js'
import FormTarjeta from './FormTarjeta.vue'
import FormResumen from './FormResumen.vue'

const gastos = useGastosStore()
const cuotas = computed(() => cuotasPorPagar(gastos.db, hoyISO()))
const cuotasDe = (t) => cuotas.value.filter((c) => c.tarjeta === t.nombre)
const error = ref('')
const mensaje = ref('')
const alta = ref(false)
const editandoId = ref('') // tarjeta en edición
const resumenDe = ref(null) // { tarjeta, fila }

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

const guardarTarjeta = (datos) => hacer('tarjeta', datos, 'Tarjeta guardada.', () => { alta.value = false; editandoId.value = '' })
const guardarResumen = (datos) => hacer('resumen', { ...datos, tarjeta: resumenDe.value.tarjeta }, 'Resumen guardado.', () => { resumenDe.value = null })

/** Estado de un resumen para mostrar: real (cargado) o estimado. */
const estadoFila = (fila) => (fila.real ? 'real' : 'estimado')
</script>

<template>
  <div>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <p v-if="!gastos.estado.tarjetas.length && !alta" class="chico">Todavía no hay tarjetas.</p>

    <section v-for="t in gastos.estado.tarjetas" :key="t.id" class="tarjeta-g">
      <h3>{{ t.nombre }}</h3>
      <FormTarjeta v-if="editandoId === t.id" :tarjeta="gastos.db.Tarjetas.find((x) => x.id === t.id)" :simple="!gastos.avanzado"
        @guardar="guardarTarjeta" @cancelar="editandoId = ''" />
      <template v-else-if="!gastos.avanzado">
        <p class="grande">{{ pesos(t.deuda.actual.cuotas) }}</p>
        <p class="chico">Cuotas del próximo resumen<template v-if="t.deuda.actual.vto"> · vence {{ diaMes(t.deuda.actual.vto) }}</template></p>
        <ul v-if="cuotasDe(t).length" class="lista">
          <li v-for="c in cuotasDe(t)" :key="c.nombre + c.ultima" class="fila">
            <span>{{ c.nombre }}<small class="medio"> · termina {{ mesLargo(c.ultima) }} ({{ c.quedan === 1 ? 'queda 1 cuota' : `quedan ${c.quedan}` }})</small></span>
            <span>{{ pesos(c.valor) }}<small class="medio"> /mes</small></span>
          </li>
        </ul>
        <p v-else class="chico">No hay compras en cuotas.</p>
        <button type="button" class="chip" @click="editandoId = t.id; alta = false">Editar tarjeta</button>
      </template>
      <template v-else>
        <p class="grande">{{ pesos(t.deuda.deuda) }}</p>
        <p class="chico">
          Resumen {{ pesos(t.deuda.saldoResumen) }} · cuotas por venir {{ pesos(t.deuda.cuotasPendientes) }}
          <template v-if="t.deuda.finCuotas"> · cuotas hasta {{ mesLargo(t.deuda.finCuotas) }}</template>
        </p>
        <ul class="lista">
          <li v-for="fila in t.filas" :key="fila.periodo" class="fila">
            <span>
              {{ mesLargo(fila.periodo) }} · vto {{ diaMes(fila.vto) }}
              <small class="medio">({{ estadoFila(fila) }}{{ fila.fechasEstimadas ? ', fechas estimadas' : '' }})</small>
            </span>
            <span class="der">
              <span>{{ pesos(fila.total) }}<small v-if="fila.pagado" class="medio"> · pagado {{ pesos(fila.pagado) }}</small></span>
              <button type="button" class="chip" @click="resumenDe = { tarjeta: t.id, fila: { periodo: fila.periodo, cierre: fila.cierre, vto: fila.vto, totalArs: fila.totalArs, totalUsd: fila.totalUsd, minimo: fila.minimo, plan: fila.plan } }">Editar</button>
            </span>
          </li>
        </ul>
        <button type="button" class="chip" @click="editandoId = t.id; alta = false">Editar tarjeta</button>
      </template>
    </section>

    <section v-if="resumenDe" class="tarjeta-g">
      <h3>Resumen de {{ mesLargo(resumenDe.fila.periodo) }}</h3>
      <FormResumen :key="resumenDe.fila.periodo + resumenDe.tarjeta" :fila="resumenDe.fila" @guardar="guardarResumen" @cancelar="resumenDe = null" />
    </section>

    <section v-if="alta" class="tarjeta-g">
      <h3>Nueva tarjeta</h3>
      <FormTarjeta :simple="!gastos.avanzado" @guardar="guardarTarjeta" @cancelar="alta = false" />
      <button type="button" class="chip" @click="alta = false">Cancelar</button>
    </section>
    <button v-else type="button" class="agregar" @click="alta = true; editandoId = ''">Agregar tarjeta</button>
  </div>
</template>

<style scoped>
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h3 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
.grande { margin: 0; font-size: 1.8rem; font-weight: 700; text-shadow: 0 0 12px var(--acento); }
.chico { color: var(--texto-suave); font-size: .85rem; margin: 4px 0 8px; }
.lista { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 8px; }
.fila { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: .9rem; }
.der { display: flex; align-items: center; gap: 8px; text-align: right; }
.medio { color: var(--texto-suave); }
.chip { border: 1px solid var(--borde); background: var(--n1); color: inherit; font: inherit; font-size: .85rem; padding: 6px 12px; border-radius: 999px; }
.agregar { width: 100%; padding: 14px; border-radius: 12px; border: 1px dashed var(--borde); background: none; color: var(--acento-claro); font: inherit; }
.mensaje { color: var(--ok); }
.error { color: var(--rosa); }
</style>
