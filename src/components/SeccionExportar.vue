<script setup>
import { computed, ref } from 'vue'
import { db } from '../db/database.js'
import { armarDias, armarRegistros, leerAlimentacion, leerPesos, nombreArchivo, ultimosDias } from '../export/datos.js'
import { entregarArchivo } from '../export/compartir.js'
import { generarExcel } from '../export/excel.js'
import { generarPdf } from '../export/pdf.js'
import { diasEntre, hoyISO } from '../utils/fecha.js'

const ATAJOS = [
  { id: 7, texto: '7 días' },
  { id: 14, texto: '14 días' },
  { id: 30, texto: '30 días' },
  { id: 'otro', texto: 'Personalizado' }
]
const seleccion = ref(7)
const desde = ref(ultimosDias(7, hoyISO()).desde)
const hasta = ref(hoyISO())
const incluirPeso = ref(false)
const ocupado = ref(false)
const mensaje = ref('')

function elegir(id) {
  seleccion.value = id
  if (id !== 'otro') {
    const r = ultimosDias(id, hoyISO())
    desde.value = r.desde
    hasta.value = r.hasta
  }
}

const error = computed(() => {
  if (!desde.value || !hasta.value) return 'Elegí las dos fechas.'
  if (desde.value > hasta.value) return 'La fecha de inicio es posterior a la final.'
  if (diasEntre(desde.value, hasta.value) > 366) return 'El rango máximo es de un año.'
  return ''
})
const cantidadDias = computed(() => (error.value ? 0 : diasEntre(desde.value, hasta.value) + 1))

async function exportar(formato) {
  if (error.value || ocupado.value) return
  ocupado.value = true
  mensaje.value = ''
  try {
    const datos = await leerAlimentacion(db, desde.value, hasta.value)
    const dias = armarDias(datos, desde.value, hasta.value)
    const pesos = incluirPeso.value ? await leerPesos(db, desde.value, hasta.value) : null
    const sinDatos = datos.comidas.length + datos.extras.length === 0
    let resultado
    if (formato === 'pdf') {
      resultado = await entregarArchivo(nombreArchivo(desde.value, hasta.value, 'pdf'),
        generarPdf({ dias, desde: desde.value, hasta: hasta.value, pesos }), 'application/pdf')
    } else {
      const buffer = await generarExcel({ dias, registros: armarRegistros(datos), pesos })
      resultado = await entregarArchivo(nombreArchivo(desde.value, hasta.value, 'xlsx'), buffer,
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    }
    if (resultado === 'cancelado') mensaje.value = 'Exportación cancelada.'
    else mensaje.value = sinDatos ? 'Listo, pero ese rango no tiene registros de alimentación.' : 'Listo.'
  } catch {
    mensaje.value = 'No se pudo generar el archivo.'
  } finally {
    ocupado.value = false
  }
}
</script>

<template>
  <section class="exportar">
    <h3>Exportar para la nutricionista</h3>
    <p class="chico">Incluye alimentación (comidas con su hora y los extras) y, si lo tildás, tu peso.</p>
    <label class="tilde"><input v-model="incluirPeso" type="checkbox" /> Incluir peso</label>
    <div class="atajos" role="group" aria-label="Rango">
      <button v-for="a in ATAJOS" :key="a.id" type="button" :class="{ activa: seleccion === a.id }" @click="elegir(a.id)">
        {{ a.texto }}
      </button>
    </div>
    <div v-if="seleccion === 'otro'" class="fechas">
      <label>Desde <input v-model="desde" type="date" :max="hasta" /></label>
      <label>Hasta <input v-model="hasta" type="date" :max="hoyISO()" /></label>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else class="chico">Del {{ desde }} al {{ hasta }} ({{ cantidadDias }} días)</p>
    <div class="botones">
      <button type="button" :disabled="!!error || ocupado" @click="exportar('pdf')">Exportar PDF</button>
      <button type="button" :disabled="!!error || ocupado" @click="exportar('excel')">Exportar Excel</button>
    </div>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
  </section>
</template>

<style scoped>
h3 { margin: 0 0 4px; font-size: 1.1rem; }
.chico { font-size: .85rem; color: var(--texto-suave); margin: 4px 0 10px; }
.atajos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.atajos button { padding: 12px 4px; min-height: 44px; font: inherit; font-size: .85rem; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); color: inherit; }
.atajos .activa { background: var(--acento-fuerte); border-color: var(--acento-fuerte); color: #fff; }
.fechas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px; }
.fechas label { display: flex; flex-direction: column; gap: 4px; font-size: .85rem; }
.fechas input { font: inherit; font-size: 16px; padding: 10px; border-radius: 10px; border: 1px solid var(--borde); background: rgba(0, 0, 0, .3); color: inherit; min-width: 0; }
.tilde { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; min-height: 44px; }
.tilde input { width: 22px; height: 22px; }
.botones { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.botones button { padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; }
.botones button:disabled { opacity: .4; }
.error { color: #ff8a8a; margin: 4px 0 10px; font-size: .9rem; }
.mensaje { margin: 10px 0 0; color: var(--ok); }
</style>
