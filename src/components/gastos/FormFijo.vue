<script setup>
import { computed, ref } from 'vue'
import { CATEGORIAS, MEDIOS } from '../../gastos/logica.js'

const props = defineProps({
  /** Fijo a editar; sin él es un alta (con monto y mes desde el que rige). */
  fijo: { type: Object, default: null },
  tarjetas: { type: Array, default: () => [] },
  mesInicial: { type: String, required: true }
})
const emit = defineEmits(['guardar', 'cancelar'])

const f = props.fijo
const nombre = ref(f?.nombre ?? '')
const tipo = ref(f?.tipo ?? 'gasto')
const medio = ref(f?.medio ?? MEDIOS[1])
const categoria = ref(f?.categoria || 'Otros')
const activo = ref(f ? f.activo === 'SI' : true)
const nota = ref(f?.nota ?? '')
const monto = ref('')
const moneda = ref('ARS')
const desde = ref(props.mesInicial)
const medios = computed(() => [...MEDIOS.map((m) => ({ valor: m, texto: m })), ...(tipo.value === 'gasto' ? props.tarjetas.map((t) => ({ valor: t.id, texto: t.nombre })) : [])])
const valido = computed(() => nombre.value.trim().length > 0)

function cambiarTipo() {
  if (!MEDIOS.includes(medio.value)) medio.value = MEDIOS[1]
}
function guardar() {
  if (!valido.value) return
  emit('guardar', {
    ...(f ? { id: f.id } : { monto: monto.value, moneda: moneda.value, desde: desde.value }),
    nombre: nombre.value.trim(), tipo: tipo.value, medio: medio.value, categoria: categoria.value,
    activo: activo.value ? 'SI' : 'NO', nota: nota.value
  })
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Nombre<input v-model="nombre" type="text" autocomplete="off" /></label>
    <label>Tipo
      <select v-model="tipo" @change="cambiarTipo"><option value="gasto">Gasto</option><option value="ingreso">Ingreso</option></select>
    </label>
    <label>{{ tipo === 'ingreso' ? 'Entra a' : 'Se paga con' }}
      <select v-model="medio"><option v-for="m in medios" :key="m.valor" :value="m.valor">{{ m.texto }}</option></select>
    </label>
    <label v-if="tipo === 'gasto'">Categoría
      <select v-model="categoria"><option v-for="c in CATEGORIAS" :key="c" :value="c">{{ c }}</option></select>
    </label>
    <template v-if="!fijo">
      <label>Monto<input v-model="monto" type="number" inputmode="decimal" min="0" step="any" /></label>
      <label>Moneda<select v-model="moneda"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select></label>
      <label>Empieza en (los meses anteriores no cambian)<input v-model="desde" type="month" /></label>
    </template>
    <label>Nota<input v-model="nota" type="text" autocomplete="off" placeholder="Opcional" /></label>
    <label v-if="fijo" class="check"><input v-model="activo" type="checkbox" /> Activo</label>
    <button type="submit" :disabled="!valido">{{ fijo ? 'Guardar cambios' : 'Agregar' }}</button>
    <button type="button" class="sec" @click="emit('cancelar')">Cancelar</button>
  </form>
</template>

<style scoped>
.sec { background: var(--n1) !important; }
.check { flex-direction: row !important; align-items: center; gap: 8px !important; }
</style>
