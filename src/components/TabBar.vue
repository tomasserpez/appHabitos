<script setup>
defineProps({ activa: { type: String, required: true } })
defineEmits(['cambiar'])
const PESTANAS = [
  { id: 'hoy', texto: 'Hoy' },
  { id: 'historial', texto: 'Historial' },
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
.tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; display: flex; background: #26223a; border-top: 1px solid #3b3659; padding-bottom: env(safe-area-inset-bottom); }
button { flex: 1; padding: 14px 0; border: 0; background: none; color: inherit; font: inherit; opacity: .6; }
button.activa { opacity: 1; color: #b4a9ff; font-weight: 600; }
</style>
