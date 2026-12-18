<script setup>
import { computed, ref, watch } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { CATEGORIAS, MEDIOS } from '../../gastos/logica.js'
import { hoyISO } from '../../utils/fecha.js'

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
  <form class="form" @submit.prevent="guardar">
    <div class="tipos" role="group" aria-label="Qué querés cargar">
      <button type="button" :class="{ activa: tipo === 'gasto' }" @click="tipo = 'gasto'">Gasto</button>
      <button type="button" :class="{ activa: tipo === 'ingreso' }" @click="tipo = 'ingreso'">Ingreso</button>
      <button v-if="tarjetas.length && gastos.avanzado" type="button" :class="{ activa: tipo === 'pago' }" @click="tipo = 'pago'">Pago de tarjeta</button>
    </div>
    <label>Monto
      <input v-model="monto" type="number" inputmode="decimal" min="0" step="any" placeholder="0" />
    </label>
    <label>Moneda
      <select v-model="moneda"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select>
    </label>
    <label v-if="tipo === 'pago'">Tarjeta
      <select v-model="tarjeta"><option v-for="t in tarjetas" :key="t.id" :value="t.id">{{ t.nombre }}</option></select>
    </label>
    <label v-else>{{ tipo === 'ingreso' ? 'Entra a' : 'Medio de pago' }}
      <select v-model="medio">
        <option v-for="m in (tipo === 'ingreso' ? mediosIngreso : mediosGasto)" :key="m.valor" :value="m.valor">{{ m.texto }}</option>
      </select>
    </label>
    <label v-if="tipo === 'gasto'">Categoría
      <select v-model="categoria"><option v-for="c in CATEGORIAS" :key="c" :value="c">{{ c }}</option></select>
    </label>
    <label v-if="conTarjeta">Cuotas
      <input v-model="cuotas" type="number" inputmode="numeric" min="1" max="60" />
    </label>
    <label v-if="tipo !== 'pago'">Detalle
      <input v-model="detalle" type="text" placeholder="Opcional" autocomplete="off" />
    </label>
    <label>Fecha
      <input v-model="fecha" type="date" />
    </label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="submit" class="grande" :disabled="!valido || guardando">Guardar</button>
  </form>
</template>

<style scoped>
.tipos { display: flex; gap: 8px; }
.tipos button { flex: 1; padding: 10px 4px; border: 0; border-radius: 10px; background: var(--panel); color: inherit; font: inherit; }
.tipos button.activa { background: var(--acento); font-weight: 600; }
.error { color: var(--rosa); margin: 0; }
</style>
