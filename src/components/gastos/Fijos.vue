<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { importe, mesLargo } from '../../gastos/formato.js'
import FormFijo from './FormFijo.vue'

const gastos = useGastosStore()
const error = ref('')
const mensaje = ref('')
const alta = ref(false)
const editandoId = ref('')
const montoDe = ref(null) // { id, monto, moneda, soloEsteMes, desde }

const mes = computed(() => gastos.estado.mes)
const ingresos = computed(() => gastos.estado.fijos.filter((f) => f.tipo === 'ingreso'))
const egresos = computed(() => gastos.estado.fijos.filter((f) => f.tipo === 'gasto'))
const nombreMedio = (medio) => gastos.db.Tarjetas.find((t) => t.id === medio)?.nombre ?? medio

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
const guardarFijo = (d) => hacer('fijo', d, 'Fijo guardado.', () => { alta.value = false; editandoId.value = '' })
const guardarMonto = () => hacer('montoFijo', montoDe.value, 'Monto guardado.', () => { montoDe.value = null })
function cambiarMonto(f) {
  montoDe.value = { id: f.id, monto: f.monto || '', moneda: f.moneda, soloEsteMes: false, desde: mes.value, nombre: f.nombre }
}
</script>

<template>
  <div>
    <p class="chico">Montos vigentes en {{ mesLargo(mes) }}.</p>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-for="grupo in [{ titulo: 'Ingresos fijos', lista: ingresos }, { titulo: 'Gastos fijos', lista: egresos }]" :key="grupo.titulo">
      <section v-if="grupo.lista.length" class="tarjeta-g">
        <h3>{{ grupo.titulo }}</h3>
        <ul class="lista">
          <li v-for="f in grupo.lista" :key="f.id">
            <FormFijo v-if="editandoId === f.id" :fijo="f" :tarjetas="gastos.db.Tarjetas" :mes-inicial="mes"
              @guardar="guardarFijo" @cancelar="editandoId = ''" />
            <div v-else class="fijo" :class="{ inactivo: f.activo !== 'SI' }">
              <div class="fila">
                <span>{{ f.nombre }}<small v-if="f.soloMes" class="medio"> · solo {{ mesLargo(f.soloMes) }}</small><small v-if="f.activo !== 'SI'" class="medio"> · inactivo</small></span>
                <span>{{ f.monto ? importe(f.monto, f.moneda) : 'Sin monto' }}</span>
              </div>
              <p class="chico">
                {{ nombreMedio(f.medio) }}<template v-if="f.categoria"> · {{ f.categoria }}</template>
                <template v-if="f.registrado"> · ya registrado: {{ importe(f.registrado.monto, f.registrado.moneda) }}</template>
                <template v-if="f.proximoCambio"> · desde {{ mesLargo(f.proximoCambio.desde) }}: {{ importe(f.proximoCambio.monto, f.proximoCambio.moneda) }}</template>
                <template v-if="f.nota"> · {{ f.nota }}</template>
              </p>
              <div class="acciones">
                <button type="button" class="chip" @click="cambiarMonto(f)">Cambiar monto</button>
                <button type="button" class="chip" @click="editandoId = f.id; alta = false">Editar</button>
              </div>
              <form v-if="montoDe?.id === f.id" class="form" @submit.prevent="guardarMonto">
                <label>Monto nuevo<input v-model="montoDe.monto" type="number" inputmode="decimal" min="0" step="any" /></label>
                <label>Moneda<select v-model="montoDe.moneda"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select></label>
                <label>Rige desde (mes)<input v-model="montoDe.desde" type="month" /></label>
                <label class="check"><input v-model="montoDe.soloEsteMes" type="checkbox" /> Solo ese mes (después vuelve al monto anterior)</label>
                <button type="submit" :disabled="montoDe.monto === ''">Guardar monto</button>
                <button type="button" class="sec" @click="montoDe = null">Cancelar</button>
              </form>
            </div>
          </li>
        </ul>
      </section>
    </template>
    <p v-if="!gastos.estado.fijos.length && !alta" class="chico">Todavía no hay fijos (sueldo, alquiler, suscripciones...).</p>

    <section v-if="alta" class="tarjeta-g">
      <h3>Nuevo fijo</h3>
      <FormFijo :tarjetas="gastos.db.Tarjetas" :mes-inicial="mes" @guardar="guardarFijo" @cancelar="alta = false" />
    </section>
    <button v-else type="button" class="agregar" @click="alta = true; editandoId = ''">Agregar fijo</button>
  </div>
</template>

<style scoped>
.tarjeta-g { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h3 { margin: 0 0 6px; font-size: .95rem; font-weight: 600; color: var(--acento-claro); }
.chico { color: var(--texto-suave); font-size: .85rem; margin: 4px 0; }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.fila { display: flex; justify-content: space-between; gap: 8px; }
.inactivo { opacity: .55; }
.medio { color: var(--texto-suave); }
.acciones { display: flex; gap: 8px; margin-top: 6px; }
.chip { border: 1px solid var(--borde); background: var(--n1); color: inherit; font: inherit; font-size: .85rem; padding: 6px 12px; border-radius: 999px; }
.agregar { width: 100%; padding: 14px; border-radius: 12px; border: 1px dashed var(--borde); background: none; color: var(--acento-claro); font: inherit; }
.sec { background: var(--n1) !important; }
.check { flex-direction: row !important; align-items: center; gap: 8px !important; }
.mensaje { color: var(--ok); }
.error { color: var(--rosa); }
</style>
