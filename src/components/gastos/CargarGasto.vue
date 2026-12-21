<script setup>
import { computed, ref, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { CATEGORIAS, MEDIOS } from '../../gastos/logica.js'
import { hoyISO } from '../../utils/fecha.js'
import { iconoCategoria } from '../../gastos/formato.js'

const props = defineProps({
  /** Atajo elegido en Hoy ({ nombre, categoria, medio }) para precargar el formulario. */
  atajo: { type: Object, default: null }
})
const emit = defineEmits(['listo'])
const gastos = useGastosStore()

const tipo = ref('gasto')
const monto = ref('')
const moneda = ref('ARS')
const fecha = ref(hoyISO())
const medio = ref(props.atajo?.medio ?? MEDIOS[1])
const tarjeta = ref('')
const categoria = ref(props.atajo?.categoria ?? 'Otros')
const detalle = ref(props.atajo?.nombre ?? '')
const cuotas = ref(1)
const error = ref('')
const guardando = ref(false)

const tarjetas = computed(() => gastos.db.Tarjetas)
const mediosGasto = computed(() => [...MEDIOS.map((m) => ({ valor: m, texto: m })), ...tarjetas.value.map((t) => ({ valor: t.id, texto: t.nombre }))])
const mediosIngreso = MEDIOS.map((m) => ({ valor: m, texto: m }))
const conTarjeta = computed(() => tipo.value === 'gasto' && tarjetas.value.some((t) => t.id === medio.value))
const valido = computed(() => Number(monto.value) > 0 && (tipo.value !== 'pago' || tarjeta.value))

watch(tipo, (t) => {
  error.value = ''
  if (t === 'ingreso' && tarjetas.value.some((x) => x.id === medio.value)) medio.value = MEDIOS[1]
  if (t === 'pago' && !tarjeta.value) tarjeta.value = tarjetas.value[0]?.id ?? ''
})
watch(conTarjeta, (c) => { if (!c) cuotas.value = 1 })

async function guardar() {
  if (!valido.value || guardando.value) return
  error.value = ''
  guardando.value = true
  try {
    await gastos.cambiar('agregar', {
      tipo: tipo.value, fecha: fecha.value, monto: Number(monto.value), moneda: moneda.value,
      medio: tipo.value === 'pago' ? MEDIOS[1] : medio.value, tarjeta: tarjeta.value,
      categoria: categoria.value, detalle: detalle.value.trim(), cuotas: Number(cuotas.value) || 1
    })
    emit('listo')
  } catch (e) {
    error.value = e.message
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <form class="caja cargar" @submit.prevent="guardar">
    <h2>➕ Cargar</h2>
    <div class="chips" role="group" aria-label="Qué querés cargar">
      <button type="button" class="chip" :class="{ sel: tipo === 'gasto' }" @click="tipo = 'gasto'">💸 Gasto</button>
      <button type="button" class="chip" :class="{ sel: tipo === 'ingreso' }" @click="tipo = 'ingreso'">💰 Ingreso</button>
      <button v-if="tarjetas.length && gastos.avanzado" type="button" class="chip" :class="{ sel: tipo === 'pago' }" @click="tipo = 'pago'">💳 Pago de tarjeta</button>
    </div>
    <label class="monto-grande">Monto
      <input v-model="monto" type="number" inputmode="decimal" min="0" step="any" placeholder="0" />
    </label>
    <div class="chips" role="group" aria-label="Moneda">
      <button type="button" class="chip" :class="{ sel: moneda === 'ARS' }" @click="moneda = 'ARS'">Pesos</button>
      <button type="button" class="chip" :class="{ sel: moneda === 'USD' }" @click="moneda = 'USD'">Dólares</button>
    </div>

    <template v-if="tipo === 'gasto'">
      <p class="etiqueta-chips">Categoría</p>
      <div class="chips" role="group" aria-label="Categoría">
        <button v-for="c in CATEGORIAS" :key="c" type="button" class="chip" :class="{ sel: categoria === c }" @click="categoria = c">{{ iconoCategoria(c) }} {{ c }}</button>
      </div>
    </template>

    <template v-if="tipo === 'pago'">
      <p class="etiqueta-chips">Tarjeta</p>
      <div class="chips" role="group" aria-label="Tarjeta">
        <button v-for="t in tarjetas" :key="t.id" type="button" class="chip" :class="{ sel: tarjeta === t.id }" @click="tarjeta = t.id">{{ t.nombre }}</button>
      </div>
    </template>
    <template v-else>
      <p class="etiqueta-chips">{{ tipo === 'ingreso' ? 'Entra a' : 'Medio de pago' }}</p>
      <div class="chips" role="group" aria-label="Medio de pago">
        <button v-for="m in (tipo === 'ingreso' ? mediosIngreso : mediosGasto)" :key="m.valor" type="button" class="chip" :class="{ sel: medio === m.valor }" @click="medio = m.valor">{{ m.texto }}</button>
      </div>
    </template>

    <label v-if="conTarjeta">Cuotas
      <input v-model="cuotas" type="number" inputmode="numeric" min="1" max="60" />
    </label>
    <div class="dos">
      <label v-if="tipo !== 'pago'">Detalle (opcional)
        <input v-model="detalle" type="text" placeholder="Opcional" autocomplete="off" />
      </label>
      <label>Fecha
        <input v-model="fecha" type="date" />
      </label>
    </div>
    <p v-if="error" class="aviso" role="alert">{{ error }}</p>
    <button type="submit" class="btn" :disabled="!valido || guardando">Guardar</button>
  </form>
</template>

<style scoped>
.cargar { display: grid; gap: 12px; }
.cargar label { display: grid; gap: 6px; font-size: .85rem; color: var(--texto-suave); }
.cargar input { padding: 12px; font: inherit; font-size: 16px; border-radius: 12px; border: 1px solid var(--borde); background: var(--panel-solida); color: var(--texto); min-width: 0; }
.monto-grande input { font-size: 2rem; font-weight: 800; text-align: center; padding: 14px; }
.etiqueta-chips { margin: 4px 0 -4px; font-size: .85rem; color: var(--texto-suave); }
.dos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
</style>
