<script setup>
import { ref } from 'vue'
import { useMedicacionStore } from '../stores/medicacion.js'
import { horaDe } from '../utils/fecha.js'
import FormMedicamento from './FormMedicamento.vue'

const med = useMedicacionStore()
const administrando = ref(false)

async function quitar(m) {
  if (!window.confirm(`¿Quitar ${m.nombre}? Las tomas que ya registraste se conservan.`)) return
  await med.quitarMedicamento(m.id)
}
async function deshacer(toma) {
  if (!window.confirm('¿Deshacer esta toma?')) return
  await med.desmarcar(toma.id)
}
function corregir(toma, evento) {
  if (evento.target.value) return med.cambiarHora(toma.id, evento.target.value)
}
</script>

<template>
  <section class="medicacion">
    <template v-if="!administrando">
      <p v-if="!med.agenda.length && !med.otras.length" class="vacio">
        {{ med.vigentes.length ? 'No hay tomas previstas para este día.' : 'Todavía no cargaste medicamentos.' }}
      </p>
      <ul v-if="med.agenda.length" class="agenda">
        <li v-for="a in med.agenda" :key="`${a.medicamentoId}-${a.horario}`" class="panel" :class="{ tomada: a.toma }">
          <div class="datos">
            <span class="horario">{{ a.horario }}</span>
            <div>
              <strong>{{ a.nombre }}</strong>
              <small v-if="a.dosis || a.nota">{{ [a.dosis, a.nota].filter(Boolean).join(' · ') }}</small>
            </div>
          </div>
          <div v-if="a.toma" class="hecha">
            <span>Tomada a las {{ horaDe(a.toma.fechaHora) }}</span>
            <input type="datetime-local" :value="a.toma.fechaHora" aria-label="Corregir hora real"
              @change="corregir(a.toma, $event)" />
            <button type="button" class="deshacer" aria-label="Deshacer toma" @click="deshacer(a.toma)">Deshacer</button>
          </div>
          <button v-else type="button" class="tomar" @click="med.marcarTomada(a)">Tomada</button>
        </li>
      </ul>
      <template v-if="med.otras.length">
        <h3>Otras tomas registradas</h3>
        <ul class="agenda">
          <li v-for="o in med.otras" :key="o.id" class="panel tomada">
            <div class="datos">
              <span class="horario">{{ horaDe(o.fechaHora) }}</span>
              <div><strong>{{ o.nombre }}</strong><small>Horario previsto {{ o.horario }}</small></div>
            </div>
            <button type="button" class="deshacer" aria-label="Deshacer toma" @click="deshacer(o)">Deshacer</button>
          </li>
        </ul>
      </template>
      <button type="button" class="administrar" @click="administrando = true">Mis medicamentos</button>
    </template>

    <template v-else>
      <button type="button" class="volver" @click="administrando = false">‹ Volver a las tomas</button>
      <article v-for="m in med.vigentes" :key="m.id" class="panel ficha">
        <h3>{{ m.nombre }}</h3>
        <FormMedicamento :medicamento="m" @guardar="med.editarMedicamento(m.id, $event)" @quitar="quitar(m)" />
      </article>
      <article class="panel ficha">
        <h3>Agregar un medicamento</h3>
        <FormMedicamento @guardar="med.agregarMedicamento" />
      </article>
    </template>
  </section>
</template>

<style scoped>
.medicacion { display: grid; gap: 12px; margin-top: 12px; }
.vacio { margin: 0; color: var(--texto-suave); }
.agenda { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.agenda li { padding: 12px 14px; border-radius: 14px; display: grid; gap: 10px; }
.agenda li.tomada { border-color: var(--ok); background: var(--ok-panel); }
.datos { display: flex; gap: 12px; align-items: center; }
.horario { font-size: 1.2rem; font-variant-numeric: tabular-nums; min-width: 56px; }
small { display: block; color: var(--texto-suave); }
.hecha { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.hecha span { flex: 1 1 100%; color: var(--ok); }
.hecha input { flex: 1; font: inherit; font-size: 16px; padding: 10px; border-radius: 10px; border: 1px solid var(--borde); background: var(--panel); color: inherit; min-height: 44px; }
.tomar { padding: 14px; border: 0; border-radius: 12px; background: var(--acento-fuerte); color: #fff; font: inherit; }
.deshacer { min-height: 44px; padding: 0 14px; border-radius: 10px; border: 1px solid var(--borde); background: none; color: inherit; font: inherit; }
.administrar, .volver { padding: 14px; border-radius: 12px; border: 1px dashed var(--borde); background: none; color: var(--acento-claro); font: inherit; }
.volver { border-style: solid; }
.ficha { padding: 12px 16px 16px; border-radius: 16px; }
h3 { margin: 4px 0 0; font-size: 1.05rem; }
</style>
