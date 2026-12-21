<script setup>
import { computed, ref } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { importe, mesLargo } from '../../gastos/formato.js'
import { sumarMes } from '../../gastos/logica.js'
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
const mover = (n) => { cerrar(); gastos.irAMes(sumarMes(mes.value, n)) }
function cerrar() { montoDe.value = null; editandoId.value = ''; alta.value = false; mensaje.value = '' }
function cambiarMonto(f) {
  montoDe.value = { id: f.id, monto: f.monto || '', moneda: f.moneda, soloEsteMes: false, desde: mes.value, nombre: f.nombre }
}
</script>

<template>
  <div>
    <nav class="mes-nav">
      <button type="button" aria-label="Mes anterior" @click="mover(-1)">‹</button>
      <h2>{{ mesLargo(mes) }}</h2>
      <button type="button" aria-label="Mes siguiente" @click="mover(1)">›</button>
    </nav>
    <p class="chico">Elegí el mes y tocá «Cambiar monto». Lo que cambies nunca modifica los meses anteriores.</p>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <template v-for="grupo in [{ titulo: 'Ingresos fijos', lista: ingresos }, { titulo: 'Gastos fijos', lista: egresos }]" :key="grupo.titulo">
      <section v-if="grupo.lista.length" class="caja">
        <h2>{{ grupo.titulo }}</h2>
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
                <template v-if="f.proximoCambio"> · 📅 desde {{ mesLargo(f.proximoCambio.desde) }}: {{ importe(f.proximoCambio.monto, f.proximoCambio.moneda) }}</template>
                <template v-if="f.nota"> · {{ f.nota }}</template>
              </p>
              <div class="acciones">
                <button type="button" class="chip" @click="cambiarMonto(f)">✏️ Cambiar monto</button>
                <button type="button" class="chip" @click="editandoId = f.id; alta = false">Más opciones</button>
              </div>
              <form v-if="montoDe?.id === f.id" class="formu" @submit.prevent="guardarMonto">
                <label>¿Cuánto es en {{ mesLargo(mes) }}?
                  <input v-model="montoDe.monto" type="number" inputmode="decimal" min="0" step="any" />
                </label>
                <div class="chips">
                  <button type="button" class="chip" :class="{ sel: montoDe.soloEsteMes }" @click="montoDe.soloEsteMes = true">Solo en {{ mesLargo(mes) }}</button>
                  <button type="button" class="chip" :class="{ sel: !montoDe.soloEsteMes }" @click="montoDe.soloEsteMes = false">Desde {{ mesLargo(mes) }} en adelante</button>
                </div>
                <button type="submit" class="btn" :disabled="montoDe.monto === ''">Guardar monto</button>
                <button type="button" class="btn sec" @click="montoDe = null">Cancelar</button>
              </form>
            </div>
          </li>
        </ul>
      </section>
    </template>
    <p v-if="!gastos.estado.fijos.length && !alta" class="chico">Todavía no hay fijos (sueldo, alquiler, suscripciones...).</p>

    <section v-if="alta" class="caja">
      <h2>Nuevo fijo</h2>
      <FormFijo :tarjetas="gastos.db.Tarjetas" :mes-inicial="mes" @guardar="guardarFijo" @cancelar="alta = false" />
    </section>
    <button v-else type="button" class="agregar" @click="alta = true; editandoId = ''">Agregar fijo</button>
  </div>
</template>

<style scoped>
.chico { color: var(--texto-suave); font-size: .85rem; margin: 4px 0; }
.lista { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
.fila { display: flex; justify-content: space-between; gap: 8px; }
.inactivo { opacity: .55; }
.medio { color: var(--texto-suave); }
.acciones { display: flex; gap: 8px; margin-top: 6px; }
.agregar { width: 100%; padding: 14px; border-radius: 12px; border: 1px dashed var(--borde); background: none; color: var(--acento-claro); font: inherit; }
.formu { display: grid; gap: 10px; margin: 8px 0; }
.formu label { display: grid; gap: 6px; font-size: .9rem; color: var(--texto-suave); }
.formu input { padding: 12px; font-size: 16px; border-radius: 12px; border: 1px solid var(--borde); background: var(--panel-solida); color: inherit; }
.mensaje { color: var(--ok); }
.error { color: var(--rosa); }
</style>
