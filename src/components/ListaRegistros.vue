<script setup>
defineProps({ items: { type: Array, required: true } })
defineEmits(['eliminar', 'editar'])
</script>

<template>
  <ul v-if="items.length" class="lista">
    <li v-for="i in items" :key="`${i.tabla}-${i.id}`">
      <button type="button" class="editar" :aria-label="'Editar ' + i.texto" @click="$emit('editar', i)">
        <span class="hora">{{ i.hora }}</span>
        <span class="texto">{{ i.texto }}</span>
      </button>
      <button type="button" :aria-label="'Eliminar ' + i.texto" @click="$emit('eliminar', i)">✕</button>
    </li>
  </ul>
  <p v-else class="vacio">Sin registros este día.</p>
</template>

<style scoped>
.lista { list-style: none; margin: 16px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
li { display: flex; gap: 10px; align-items: center; background: var(--panel); border-radius: 12px; padding: 10px 12px; }
.hora { opacity: .6; font-variant-numeric: tabular-nums; }
.editar { flex: 1; display: flex; gap: 10px; text-align: left; opacity: 1; padding: 0; font: inherit; }
.texto { flex: 1; }
button { border: 0; background: none; color: inherit; opacity: .85; padding: 6px; min-width: 44px; min-height: 44px; }
.vacio { opacity: .6; margin-top: 16px; }
</style>
