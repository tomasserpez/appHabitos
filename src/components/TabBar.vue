<script setup>
defineProps({ activa: { type: String, required: true } })
defineEmits(['cambiar'])
const PESTANAS = [
  { id: 'hoy', texto: 'Hoy' },
  { id: 'historial', texto: 'Historial' },
  { id: 'perfil', texto: 'Perfil' },
  { id: 'gastos', texto: 'Gastos' },
  { id: 'ajustes', texto: 'Ajustes' }
]
</script>

<template>
  <nav class="tabbar" aria-label="Navegación principal">
    <button v-for="p in PESTANAS" :key="p.id" type="button" :class="{ activa: activa === p.id }"
      :aria-current="activa === p.id ? 'page' : undefined" @click="$emit('cambiar', p.id)">
      {{ p.texto }}
    </button>
  </nav>
</template>

<style scoped>
.tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; display: flex; background: var(--panel-solida); border-top: 1px solid var(--borde); padding-bottom: env(safe-area-inset-bottom); }
button { flex: 1; padding: 14px 0; border: 0; background: none; color: inherit; font: inherit; opacity: .75; min-height: 48px; }
button.activa { opacity: 1; color: var(--acento-claro); font-weight: 600; text-shadow: 0 0 10px var(--acento); }
</style>
