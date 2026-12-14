<script setup>
import { useDatosStore } from '../stores/datos.js'

defineEmits(['ir'])
const datos = useDatosStore()
</script>

<template>
  <aside v-if="datos.recordatorio.recordar" class="cartel panel" role="status">
    <p>
      <strong>Hacé un backup.</strong>
      {{ datos.ultimoBackup ? `Hace ${datos.recordatorio.dias} días que no guardás uno.` : 'Todavía no guardaste ninguno.' }}
      Si borrás los datos de Safari, se pierden.
    </p>
    <div class="botones">
      <button type="button" class="ir" @click="$emit('ir')">Ir al backup</button>
      <button type="button" class="descartar" @click="datos.descartarRecordatorio()">Hoy no</button>
    </div>
  </aside>
</template>

<style scoped>
.cartel { margin-bottom: 14px; padding: 12px 14px; border-radius: 16px; background: var(--panel); border: 1px solid var(--rosa) !important; box-shadow: 0 0 14px rgba(255, 107, 214, .25); }
p { margin: 0 0 10px; font-size: .9rem; line-height: 1.4; }
.botones { display: flex; gap: 8px; }
button { flex: 1; padding: 12px; min-height: 44px; border-radius: 10px; font: inherit; border: 0; }
.ir { background: var(--acento-fuerte); color: #fff; }
.descartar { background: none; border: 1px solid var(--borde); color: var(--texto-suave); }
</style>
