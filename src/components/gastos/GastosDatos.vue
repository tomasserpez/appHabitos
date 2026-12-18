<script setup>
import { ref, shallowRef } from 'vue'
import { useGastosStore } from '../../stores/gastos.js'
import { leerExcelGastos, resumenDeDatos } from '../../gastos/excel.js'
import { crearBackupGastos, leerBackupGastos } from '../../gastos/backup.js'
import { config } from '../../gastos/logica.js'
import { conAvanzado } from '../../gastos/modo.js'
import { entregarArchivo } from '../../export/compartir.js'
import { hoyISO } from '../../utils/fecha.js'

const gastos = useGastosStore()
const mensaje = ref('')
const error = ref('')
// shallowRef: IndexedDB no puede clonar los proxies reactivos de Vue.
const pendiente = shallowRef(null) // datos leídos, esperando confirmar el reemplazo
const origen = ref('')
const esExcel = ref(false)
const cuenta = ref(null)
const tipoCambio = ref(config(gastos.db, 'tipoCambio') || '')
const reserva = ref(config(gastos.db, 'reservaComida') || '')
const NOMBRES = { Config: 'ajustes', Tarjetas: 'tarjetas', Resumenes: 'resúmenes', Cuotas: 'cuotas', Movimientos: 'movimientos', CambiosFijos: 'cambios de fijos', Fijos: 'fijos' }

function limpiar() { mensaje.value = ''; error.value = '' }

function leerComoTexto(archivo) {
  if (archivo.text) return archivo.text()
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(lector.result)
    lector.onerror = () => reject(lector.error)
    lector.readAsText(archivo)
  })
}

async function elegirExcel(e) {
  limpiar()
  const archivo = e.target.files?.[0]
  e.target.value = ''
  if (!archivo) return
  try {
    pendiente.value = await leerExcelGastos(archivo)
    origen.value = 'el Excel'
    esExcel.value = true
    cuenta.value = resumenDeDatos(pendiente.value)
  } catch (err) {
    error.value = err.message
  }
}

async function elegirBackup(e) {
  limpiar()
  const archivo = e.target.files?.[0]
  e.target.value = ''
  if (!archivo) return
  try {
    pendiente.value = leerBackupGastos(await leerComoTexto(archivo))
    origen.value = 'el backup'
    esExcel.value = false
    cuenta.value = resumenDeDatos(pendiente.value)
  } catch (err) {
    error.value = err.message
  }
}

async function confirmar() {
  try {
    // Cargar un Excel habilita las funciones de deuda; un backup conserva lo que tenía.
    await gastos.reemplazar(esExcel.value ? conAvanzado(pendiente.value) : pendiente.value)
    mensaje.value = 'Datos cargados. Lo anterior se reemplazó.'
    tipoCambio.value = config(gastos.db, 'tipoCambio') || ''
    reserva.value = config(gastos.db, 'reservaComida') || ''
  } catch (err) {
    error.value = err.message
  }
  pendiente.value = null
}

async function hacerBackup() {
  limpiar()
  const nombre = `gastos-${hoyISO()}.json`
  const r = await entregarArchivo(nombre, JSON.stringify(crearBackupGastos(gastos.db)), 'application/json')
  if (r !== 'cancelado') mensaje.value = r === 'compartido' ? 'Backup compartido.' : 'Backup descargado.'
}

async function guardarAjuste(accion, valor, texto) {
  limpiar()
  try {
    await gastos.cambiar(accion, { valor: Number(valor) })
    mensaje.value = `${texto} guardado.`
  } catch (err) {
    error.value = err.message
  }
}

async function borrar() {
  limpiar()
  if (!window.confirm('Se borran todos los datos de gastos de este teléfono. No se puede deshacer. ¿Seguro?')) return
  await gastos.vaciar()
  mensaje.value = 'Datos de gastos borrados.'
  tipoCambio.value = ''
  reserva.value = ''
}
</script>

<template>
  <div class="datos">
    <section class="bloque">
      <h2>Cargar tu archivo</h2>
      <p>Bajá la planilla de Google Sheets como Excel (Archivo → Descargar → Microsoft Excel) y elegila acá. Se lee en tu teléfono; no se sube a ningún lado.</p>
      <label class="archivo">Elegir Excel (.xlsx)
        <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" @change="elegirExcel" />
      </label>
      <div v-if="pendiente" class="confirmar">
        <p>Voy a reemplazar todo lo de gastos por lo que trae {{ origen }}:</p>
        <ul><li v-for="(n, t) in cuenta" :key="t">{{ n }} {{ NOMBRES[t] }}</li></ul>
        <div class="acciones">
          <button type="button" class="fuerte" @click="confirmar">Reemplazar</button>
          <button type="button" @click="pendiente = null">Cancelar</button>
        </div>
      </div>
    </section>

    <section class="bloque">
      <h2>Ajustes básicos</h2>
      <form class="form" @submit.prevent="guardarAjuste('tipoCambio', tipoCambio, 'Tipo de cambio')">
        <label>Pesos por dólar
          <input v-model="tipoCambio" type="number" inputmode="decimal" min="0" step="any" />
        </label>
        <button type="submit" :disabled="!(Number(tipoCambio) > 0)">Guardar tipo de cambio</button>
      </form>
      <form class="form" @submit.prevent="guardarAjuste('reservaComida', reserva, 'Plata para comida')">
        <label>Plata para comida por mes
          <input v-model="reserva" type="number" inputmode="decimal" min="0" step="any" />
        </label>
        <button type="submit" :disabled="reserva === '' || Number(reserva) < 0">Guardar plata para comida</button>
      </form>
    </section>

    <section class="bloque">
      <h2>Backup de gastos</h2>
      <p>Es aparte del backup de hábitos: guarda solo los datos de gastos.</p>
      <div class="acciones">
        <button type="button" @click="hacerBackup">Hacer backup</button>
        <label class="archivo chico">Restaurar backup
          <input type="file" accept=".json,application/json" @change="elegirBackup" />
        </label>
      </div>
    </section>

    <section class="bloque">
      <h2>Borrar</h2>
      <button type="button" class="peligro" @click="borrar">Borrar todos los datos de gastos</button>
    </section>

    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.bloque { background: var(--panel); border: 1px solid var(--borde); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; }
h2 { margin: 0 0 6px; font-size: 1rem; color: var(--acento-claro); }
p { margin: 6px 0; font-size: .9rem; color: var(--texto-suave); }
.archivo { display: inline-block; padding: 12px 16px; border-radius: 12px; background: var(--acento-fuerte); color: #fff; text-align: center; }
.archivo.chico { background: var(--n1); }
.archivo input { display: none; }
.acciones { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.acciones button { font: inherit; padding: 12px 16px; border: 1px solid var(--borde); border-radius: 12px; background: var(--n1); color: inherit; }
.acciones .fuerte { background: var(--acento-fuerte); border: 0; color: #fff; }
.confirmar { margin-top: 12px; border-top: 1px solid var(--borde); padding-top: 8px; }
.confirmar ul { margin: 6px 0; padding-left: 20px; }
.peligro { font: inherit; padding: 12px 16px; border-radius: 12px; border: 1px solid var(--rosa); background: none; color: var(--rosa); }
.mensaje { color: var(--ok); }
.error { color: var(--rosa); }
</style>
