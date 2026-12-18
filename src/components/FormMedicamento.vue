<script setup>
import { computed, ref } from 'vue'
import { DIAS_SEMANA, TODOS_LOS_DIAS, horariosDeTexto, pautaEn, validarMedicamento } from '../utils/medicacion.js'
import { hoyISO } from '../utils/fecha.js'

const props = defineProps({
  /** Medicamento a editar; si no viene, el formulario es de alta. */
  medicamento: { type: Object, default: null }
})
const emit = defineEmits(['guardar', 'quitar'])

const pauta = props.medicamento ? pautaEn(props.medicamento, hoyISO()) : null
const nombre = ref(props.medicamento?.nombre ?? '')
const dosis = ref(props.medicamento?.dosis ?? '')
const nota = ref(props.medicamento?.nota ?? '')
const horarios = ref(pauta ? pauta.horarios.join(', ') : '')
const dias = ref(pauta ? [...pauta.dias] : [...TODOS_LOS_DIAS])

const datos = computed(() => ({
  nombre: nombre.value, dosis: dosis.value, nota: nota.value,
  horarios: horariosDeTexto(horarios.value), dias: dias.value
}))
const error = computed(() => validarMedicamento(datos.value))

function guardar() {
  if (error.value) return
  emit('guardar', { ...datos.value, dias: [...dias.value].sort() })
  if (!props.medicamento) {
    nombre.value = ''; dosis.value = ''; nota.value = ''; horarios.value = ''
    dias.value = [...TODOS_LOS_DIAS]
  }
}
</script>

<template>
  <form class="form" @submit.prevent="guardar">
    <label>Medicamento
      <input v-model="nombre" type="text" placeholder="Nombre" />
    </label>
    <label>Dosis (opcional)
      <input v-model="dosis" type="text" placeholder="Por ejemplo: 1 comprimido de 50 mg" />
    </label>
    <label>Nota (opcional)
      <input v-model="nota" type="text" placeholder="Por ejemplo: con comida" />
    </label>
    <label>Horarios (separados por coma)
      <input v-model="horarios" type="text" inputmode="numeric" placeholder="08:00, 20:00" />
    </label>
    <fieldset class="dias">
      <legend>Días</legend>
      <div class="chips">
      <label v-for="(d, i) in DIAS_SEMANA" :key="d" class="dia-check" :class="{ marcado: dias.includes(i) }">
        <input v-model="dias" type="checkbox" :value="i" :aria-label="d" />
        <span>{{ d }}</span>
      </label>
      </div>
    </fieldset>
    <p v-if="medicamento" class="chico">
      Si cambiás horarios o días, rigen desde hoy: los días anteriores se siguen mostrando como estaban.
    </p>
    <button type="submit" :disabled="!!error">{{ medicamento ? 'Guardar cambios' : 'Agregar medicamento' }}</button>
    <button v-if="medicamento" type="button" class="quitar" @click="emit('quitar')">Quitar este medicamento</button>
  </form>
</template>

<style scoped>
.dias { border: 0; padding: 0; margin: 0; min-width: 0; }
.chips { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.dias legend { font-size: .9rem; padding: 0; margin-bottom: 6px; }
.dia-check { position: relative; }
.dia-check input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; }
.dia-check span { display: block; text-align: center; padding: 12px 0; min-height: 44px; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); font-size: .8rem; }
.dia-check.marcado span { background: var(--acento-fuerte); border-color: var(--acento-fuerte); color: #fff; }
.chico { margin: 0; font-size: .85rem; color: var(--texto-suave); }
.quitar { background: none !important; border: 1px solid var(--borde) !important; }
</style>
