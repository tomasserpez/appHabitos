<script setup>
defineProps({
  activa: { type: String, required: true },
  /** Con un Excel cargado aparece la pestaña Deuda. */
  conDeuda: { type: Boolean, default: false }
})
defineEmits(['cambiar'])

const TODAS = [
  { id: 'hoy', icono: '🏠', texto: 'Hoy' },
  { id: 'cargar', icono: '➕', texto: 'Cargar' },
  { id: 'mes', icono: '📅', texto: 'Mi mes' },
  { id: 'deuda', icono: '💳', texto: 'Deuda', soloDeuda: true },
  { id: 'mas', icono: '⚙️', texto: 'Más' }
]
</script>

<template>
  <nav class="barra-gastos" aria-label="Menú de gastos">
    <template v-for="p in TODAS" :key="p.id">
      <button v-if="conDeuda || !p.soloDeuda" type="button" :class="{ activa: activa === p.id }"
        :aria-current="activa === p.id ? 'page' : undefined" @click="$emit('cambiar', p.id)">
        <span class="icono" aria-hidden="true">{{ p.icono }}</span>
        <span class="texto">{{ p.texto }}</span>
      </button>
    </template>
  </nav>
</template>

<style scoped>
.barra-gastos { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; display: flex; gap: 4px; padding: 6px 6px calc(6px + env(safe-area-inset-bottom)); background: var(--panel-solida); border-top: 1px solid var(--borde); backdrop-filter: blur(12px); }
button { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 0; min-height: 54px; border: 0; border-radius: 14px; background: none; color: inherit; font: inherit; opacity: .75; }
.icono { font-size: 1.4rem; line-height: 1.2; }
.texto { font-size: .75rem; }
button.activa { opacity: 1; background: var(--acento-fuerte); color: #fff; font-weight: 700; box-shadow: 0 0 14px rgba(111, 92, 240, .55); }
</style>
