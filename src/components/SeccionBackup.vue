<script setup>
import { ref, shallowRef } from 'vue'
import { useDatosStore } from '../stores/datos.js'
import { useJuegoStore } from '../stores/juego.js'
import { useRegistroStore } from '../stores/registro.js'
import { useMedicacionStore } from '../stores/medicacion.js'
import { usePesoStore } from '../stores/peso.js'
import { resumenBackup } from '../export/backup.js'
import { etiquetaDia } from '../utils/fecha.js'

const datos = useDatosStore()
const registro = useRegistroStore()
const juego = useJuegoStore()
const medicacion = useMedicacionStore()
const peso = usePesoStore()

const mensaje = ref('')
const error = ref('')
// shallowRef: IndexedDB no puede clonar los proxies reactivos de Vue.
const pendiente = shallowRef(null) // backup leído, esperando elegir cómo restaurar
const resumen = ref(null)
const dias = ref(datos.recordatorioDias)

function leerArchivo(archivo) {
  if (archivo.text) return archivo.text()
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(lector.result)
    lector.onerror = () => reject(lector.error)
    lector.readAsText(archivo)
  })
}

async function hacerBackup() {
  mensaje.value = ''
  error.value = ''
  try {
    const r = await datos.hacerBackup()
    mensaje.value = r === 'cancelado' ? 'Backup cancelado.' : 'Backup guardado.'
  } catch {
    error.value = 'No se pudo crear el backup.'
  }
}

async function elegirArchivo(evento) {
  const archivo = evento.target.files?.[0]
  mensaje.value = ''
  error.value = ''
  if (!archivo) return
  try {
    const backup = datos.leerBackup(await leerArchivo(archivo))
    pendiente.value = backup
    resumen.value = resumenBackup(backup)
  } catch (e) {
    error.value = e.message
  }
  evento.target.value = ''
}

async function restaurar(modo) {
  const backup = pendiente.value
  pendiente.value = null
  try {
    await datos.restaurar(backup, modo)
    await registro.iniciar()
    await Promise.all([medicacion.iniciar(), peso.iniciar()])
    await juego.recalcular({ celebrando: false })
    mensaje.value = modo === 'reemplazar' ? 'Backup restaurado: se reemplazaron los datos.' : 'Backup combinado con tus datos.'
  } catch {
    error.value = 'No se pudo restaurar el backup.'
  }
}

async function guardarDias() {
  const n = Math.floor(Number(dias.value))
  if (n >= 1 && n <= 90) await datos.guardarRecordatorioDias(n)
}
</script>

<template>
  <section class="backup">
    <h3>Backup</h3>
    <p class="chico">
      Tus datos viven solo en este iPhone. Guardá un backup en iCloud Drive o Archivos para no perderlos.
      <template v-if="datos.ultimoBackup">Último backup: {{ etiquetaDia(datos.ultimoBackup) }} ({{ datos.ultimoBackup }}).</template>
      <template v-else>Todavía no hiciste ninguno.</template>
    </p>
    <div class="botones">
      <button type="button" @click="hacerBackup">Hacer backup ahora</button>
      <label class="archivo">
        Restaurar desde archivo
        <input type="file" accept="application/json,.json" @change="elegirArchivo" />
      </label>
    </div>
    <label class="dias">Recordarme cada
      <input v-model="dias" type="number" inputmode="numeric" min="1" max="90" @change="guardarDias" /> días
    </label>
    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div v-if="pendiente" class="velo" role="dialog" aria-label="Restaurar backup">
      <div class="dialogo">
        <h4>Restaurar backup</h4>
        <p class="chico">
          El archivo tiene {{ resumen.comidas }} comidas, {{ resumen.extras }} extras, {{ resumen.agua }} registros de agua,
          {{ resumen.minutos }} registros de minutos y {{ resumen.canjes }} premios.
        </p>
        <button type="button" class="peligro" @click="restaurar('reemplazar')">
          Reemplazar todo
          <small>Borra lo que hay ahora y deja lo del archivo.</small>
        </button>
        <button type="button" @click="restaurar('combinar')">
          Combinar
          <small>Suma lo del archivo sin duplicar lo que ya tenés.</small>
        </button>
        <button type="button" class="cancelar" @click="pendiente = null">Cancelar</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
h3 { margin: 0 0 4px; font-size: 1.1rem; }
.chico { font-size: .85rem; color: var(--texto-suave); margin: 4px 0 10px; line-height: 1.4; }
.botones { display: grid; gap: 8px; }
.botones button, .archivo { padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; text-align: center; }
.archivo { background: var(--panel); border: 1px solid var(--borde); position: relative; overflow: hidden; }
.archivo input { position: absolute; inset: 0; opacity: 0; width: 100%; }
.dias { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: .9rem; }
.dias input { width: 70px; font: inherit; font-size: 16px; padding: 8px; border-radius: 10px; border: 1px solid var(--borde); background: rgba(0, 0, 0, .3); color: inherit; }
.mensaje { margin: 10px 0 0; color: var(--ok); }
.error { margin: 10px 0 0; color: #ff8a8a; }
.velo { position: fixed; inset: 0; z-index: 35; display: grid; place-items: center; padding: 20px; background: rgba(4, 2, 16, .8); }
.dialogo { width: 100%; max-width: 420px; padding: 20px; border-radius: 20px; background: var(--panel-solida); border: 1px solid var(--borde); display: grid; gap: 10px; }
h4 { margin: 0; font-size: 1.2rem; }
.dialogo button { padding: 14px; border: 1px solid var(--borde); border-radius: 12px; background: var(--panel); color: inherit; font: inherit; text-align: left; }
.dialogo small { display: block; color: var(--texto-suave); margin-top: 2px; }
.dialogo .peligro { border-color: #ff8a8a; }
.dialogo .cancelar { text-align: center; background: none; color: var(--texto-suave); }
</style>
