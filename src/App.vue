<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRegistroStore } from './stores/registro.js'
import { etiquetaDia } from './utils/fecha.js'
import { TIPOS_CAMINATA } from './utils/metas.js'
import { formatearRegistro } from './utils/registros.js'
import TarjetaHabito from './components/TarjetaHabito.vue'
import HojaCarga from './components/HojaCarga.vue'
import ListaRegistros from './components/ListaRegistros.vue'
import FormComida from './components/FormComida.vue'
import FormExtra from './components/FormExtra.vue'
import FormAgua from './components/FormAgua.vue'
import FormMinutos from './components/FormMinutos.vue'

const store = useRegistroStore()
const abierta = ref(null) // 'comidas' | 'agua' | 'caminata' | 'piano'
const pestana = ref('comida') // dentro de comidas: 'comida' | 'extra'

onMounted(() => store.iniciar())

const opcionesPiano = computed(() => [
  { valor: 'hanon', texto: 'Hanon (precalentamiento)' },
  { valor: 'pieza', texto: `Pieza: ${store.piezaActual}` }
])

const titulos = { comidas: 'Alimentación', agua: 'Agua', caminata: 'Caminata', piano: 'Piano' }
const tablaDe = { comidas: 'comidas', agua: 'agua', caminata: 'caminatas', piano: 'piano' }

const items = computed(() => {
  const r = store.registros
  if (abierta.value === 'comidas') {
    return [
      ...r.comidas.map((x) => ({ ...formatearRegistro('comidas', x), tabla: 'comidas' })),
      ...r.extras.map((x) => ({ ...formatearRegistro('extras', x), tabla: 'extras' }))
    ].sort((a, b) => a.hora.localeCompare(b.hora))
  }
  const tabla = tablaDe[abierta.value]
  return tabla ? r[tabla].map((x) => ({ ...formatearRegistro(tabla, x), tabla })) : []
})

function guardar(tabla, datos) {
  return store.agregar(tabla, datos)
}
function guardarMinutos(tabla, { minutos, opcion, fechaHora }) {
  if (tabla === 'caminatas') return store.agregar(tabla, { minutos, tipo: opcion, fechaHora })
  return store.agregar(tabla, {
    minutos,
    bloque: opcion,
    pieza: opcion === 'pieza' ? store.piezaActual : null,
    fechaHora
  })
}
function eliminar(item) {
  if (!window.confirm('¿Eliminar este registro?')) return
  return store.eliminar(item.tabla, item.id)
}
</script>

<template>
  <main class="app">
    <nav class="dia">
      <button type="button" aria-label="Día anterior" @click="store.cambiarDia(-1)">‹</button>
      <h1>{{ etiquetaDia(store.fecha) }}</h1>
      <button type="button" aria-label="Día siguiente" :disabled="store.esHoy" @click="store.cambiarDia(1)">›</button>
    </nav>

    <section class="tarjetas">
      <TarjetaHabito titulo="Alimentación" :resumen="`${store.progresoComidas.valor} de 4 comidas`"
        :porcentaje="store.progresoComidas.porcentaje" :cumplida="store.progresoComidas.cumplida"
        @abrir="abierta = 'comidas'" />
      <TarjetaHabito titulo="Agua" :resumen="`${store.progresoAgua.valor} de 2000 ml`"
        :porcentaje="store.progresoAgua.porcentaje" :cumplida="store.progresoAgua.cumplida"
        @abrir="abierta = 'agua'" />
      <TarjetaHabito titulo="Caminata" :resumen="`${store.progresoCaminata.valor} de 30 min`"
        :porcentaje="store.progresoCaminata.porcentaje" :cumplida="store.progresoCaminata.cumplida"
        @abrir="abierta = 'caminata'" />
      <TarjetaHabito titulo="Piano" :resumen="`${store.progresoPiano.valor} de 30 min`"
        :porcentaje="store.progresoPiano.porcentaje" :cumplida="store.progresoPiano.cumplida"
        @abrir="abierta = 'piano'" />
    </section>

    <HojaCarga v-if="abierta" :titulo="`${titulos[abierta]} · ${etiquetaDia(store.fecha)}`" @cerrar="abierta = null">
      <template v-if="abierta === 'comidas'">
        <div class="pestanas">
          <button type="button" :class="{ activa: pestana === 'comida' }" @click="pestana = 'comida'">Comida</button>
          <button type="button" :class="{ activa: pestana === 'extra' }" @click="pestana = 'extra'">Extra</button>
        </div>
        <FormComida v-if="pestana === 'comida'" :key="store.fecha" :fecha-hora-inicial="store.fechaHoraPorDefecto()"
          :sugerencias="store.sugerencias" @guardar="guardar('comidas', $event)" />
        <FormExtra v-else :key="store.fecha" :fecha-hora-inicial="store.fechaHoraPorDefecto()"
          :sugerencias="store.sugerencias" @guardar="guardar('extras', $event)" />
      </template>
      <FormAgua v-else-if="abierta === 'agua'" :key="store.fecha" :vaso-ml="store.vasoMl"
        :fecha-hora-inicial="store.fechaHoraPorDefecto()" @guardar="guardar('agua', $event)" />
      <FormMinutos v-else-if="abierta === 'caminata'" :key="store.fecha" :opciones="TIPOS_CAMINATA"
        etiqueta-opcion="Dónde caminaste" :fecha-hora-inicial="store.fechaHoraPorDefecto()"
        @guardar="guardarMinutos('caminatas', $event)" />
      <FormMinutos v-else :key="store.fecha" :opciones="opcionesPiano" etiqueta-opcion="Qué practicaste"
        :fecha-hora-inicial="store.fechaHoraPorDefecto()" @guardar="guardarMinutos('piano', $event)" />
      <ListaRegistros :items="items" @eliminar="eliminar" />
    </HojaCarga>
  </main>
</template>

<style>
* { box-sizing: border-box; }
body { margin: 0; font-family: -apple-system, system-ui, sans-serif; background: #1e1b2e; color: #f1eefc; }
.app { padding: calc(env(safe-area-inset-top) + 12px) 16px 24px; max-width: 520px; margin: 0 auto; }
.dia { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.dia h1 { margin: 0; font-size: 1.4rem; }
.dia button { border: 0; background: #2a2640; color: inherit; font-size: 1.4rem; width: 44px; height: 44px; border-radius: 12px; }
.dia button:disabled { opacity: .3; }
.tarjetas { display: grid; gap: 12px; }
.form { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
.form label { display: flex; flex-direction: column; gap: 4px; font-size: .9rem; opacity: .95; }
.form input, .form select { font: inherit; font-size: 16px; padding: 12px; border-radius: 10px; border: 1px solid #3b3659; background: #2a2640; color: inherit; }
.form button { font: inherit; padding: 14px; border: 0; border-radius: 12px; background: #8b7cf6; color: #fff; }
.form button:disabled { opacity: .4; }
.form .grande { padding: 18px; font-size: 1.1rem; }
.pestanas { display: flex; gap: 8px; margin-top: 12px; }
.pestanas button { flex: 1; padding: 10px; border: 0; border-radius: 10px; background: #2a2640; color: inherit; font: inherit; }
.pestanas .activa { background: #8b7cf6; }
</style>
