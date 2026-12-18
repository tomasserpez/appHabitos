<script setup>
import { useRegistroStore } from '../stores/registro.js'
import { metaEn } from '../utils/habitos.js'
import { hoyISO } from '../utils/fecha.js'
import FormHabito from './FormHabito.vue'

const emit = defineEmits(['cambio'])
const store = useRegistroStore()

async function guardar(id, datos) {
  await store.editarHabito(id, datos)
  emit('cambio')
}
async function agregar(datos) {
  await store.nuevoHabito(datos)
  emit('cambio')
}
async function quitar(h) {
  if (!window.confirm(`¿Quitar ${h.nombre}? Lo que ya registraste se conserva en el historial.`)) return
  await store.sacarHabito(h.id)
  emit('cambio')
}
</script>

<template>
  <section class="editor">
    <p class="chico">Alimentación y Agua son fijos. Los demás hábitos los podés cambiar, quitar o reemplazar.</p>
    <article v-for="h in store.habitos.filter((x) => !x.hasta || x.hasta >= hoyISO())" :key="h.id" class="panel fila">
      <h3>{{ h.nombre }}</h3>
      <FormHabito :habito="h" :meta-actual="metaEn(h, hoyISO())" @guardar="guardar(h.id, $event)" @quitar="quitar(h)" />
    </article>
    <article class="panel fila">
      <h3>Agregar un hábito</h3>
      <FormHabito @guardar="agregar" />
    </article>
  </section>
</template>

<style scoped>
.editor { display: grid; gap: 12px; margin-top: 12px; }
.fila { padding: 12px 16px 16px; border-radius: 16px; }
h3 { margin: 4px 0 0; font-size: 1.05rem; }
.chico { margin: 0; font-size: .85rem; color: var(--texto-suave); }
</style>
