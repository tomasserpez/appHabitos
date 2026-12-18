<script setup>
import { ref } from 'vue'

const props = defineProps({
  /** Datos del resumen (periodo, cierre, vto y lo ya cargado) para precargar. */
  fila: { type: Object, required: true }
})
const emit = defineEmits(['guardar', 'cancelar'])

const f = props.fila
const cierre = ref(f.cierre)
const vto = ref(f.vto)
const totalArs = ref(f.totalArs === '' ? '' : f.totalArs)
const totalUsd = ref(f.totalUsd === '' ? '' : f.totalUsd)
const minimo = ref(f.minimo === '' ? '' : f.minimo)
const plan = ref(f.plan ?? '')

function guardar() {
  emit('guardar', { periodo: f.periodo, cierre: cierre.value, vto: vto.value, totalArs: totalArs.value, totalUsd: totalUsd.value, minimo: minimo.value, plan: plan.value })
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Cierre<input v-model="cierre" type="date" /></label>
    <label>Vencimiento<input v-model="vto" type="date" /></label>
    <label>Total en pesos<input v-model="totalArs" type="number" inputmode="decimal" min="0" step="any" /></label>
    <label>Total en dólares<input v-model="totalUsd" type="number" inputmode="decimal" min="0" step="any" /></label>
    <label>Pago mínimo<input v-model="minimo" type="number" inputmode="decimal" min="0" step="any" /></label>
    <label>Pago previsto
      <input v-model="plan" type="text" placeholder="«total», «maximo» o un monto" autocomplete="off" />
    </label>
    <button type="submit">Guardar resumen</button>
    <button type="button" class="sec" @click="emit('cancelar')">Cancelar</button>
  </form>
</template>

<style scoped>
.sec { background: var(--n1) !important; }
</style>
