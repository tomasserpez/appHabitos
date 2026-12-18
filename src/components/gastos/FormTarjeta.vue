<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  /** Tarjeta a editar; sin ella el formulario es de alta. */
  tarjeta: { type: Object, default: null },
  /** Sin intereses ni plan de pago: solo nombre y días de cierre y vencimiento. */
  simple: { type: Boolean, default: false }
})
const emit = defineEmits(['guardar', 'cancelar'])

const t = props.tarjeta
const nombre = ref(t?.nombre ?? '')
// La TEM y el IVA se muestran en porcentaje y se guardan como fracción (5 % = 0,05).
const tem = ref(t ? +(t.tem * 100).toFixed(4) : '')
const iva = ref(t ? +(t.iva * 100).toFixed(4) : 21)
const diaCierre = ref(t?.diaCierre || '')
const diaVto = ref(t?.diaVto || '')
const plan = ref(t?.plan ?? '')
const consumo = ref(t?.consumoEstimado || '')
const valido = computed(() => nombre.value.trim().length > 0)

function guardar() {
  if (!valido.value) return
  if (props.simple) {
    emit('guardar', { ...(t ? { id: t.id } : {}), nombre: nombre.value, diaCierre: diaCierre.value, diaVto: diaVto.value })
    return
  }
  emit('guardar', {
    ...(t ? { id: t.id } : {}),
    nombre: nombre.value, tem: Number(tem.value || 0) / 100, iva: Number(iva.value || 0) / 100,
    diaCierre: diaCierre.value, diaVto: diaVto.value, plan: plan.value, consumoEstimado: consumo.value
  })
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Nombre<input v-model="nombre" type="text" autocomplete="off" /></label>
    <template v-if="!simple">
    <label>TEM (% mensual)<input v-model="tem" type="number" inputmode="decimal" min="0" step="any" /></label>
    <label>IVA sobre intereses (%)<input v-model="iva" type="number" inputmode="decimal" min="0" step="any" /></label>
    </template>
    <label>Día de cierre<input v-model="diaCierre" type="number" inputmode="numeric" min="1" max="31" placeholder="Si no, se estima" /></label>
    <label>Día de vencimiento<input v-model="diaVto" type="number" inputmode="numeric" min="1" max="31" placeholder="Si no, se estima" /></label>
    <template v-if="!simple">
    <label>Pago previsto por resumen
      <input v-model="plan" type="text" placeholder="«total», «maximo» o un monto" autocomplete="off" />
    </label>
    <label>Consumo estimado por mes<input v-model="consumo" type="number" inputmode="decimal" min="0" step="any" /></label>
    </template>
    <button type="submit" :disabled="!valido">{{ tarjeta ? 'Guardar cambios' : 'Agregar tarjeta' }}</button>
    <button v-if="tarjeta" type="button" class="sec" @click="emit('cancelar')">Cancelar</button>
  </form>
</template>

<style scoped>
.sec { background: var(--n1) !important; }
</style>
