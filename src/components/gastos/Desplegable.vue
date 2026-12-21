<script setup>
import { ref } from 'vue'

const props = defineProps({
  /** Emoji que va antes del título. */
  icono: { type: String, default: '' },
  titulo: { type: String, required: true },
  /** Texto a la derecha del título (por ejemplo un total). */
  resumen: { type: String, default: '' },
  abierto: { type: Boolean, default: false },
  /** Versión liviana, sin recuadro propio (para usar dentro de otra tarjeta). */
  plano: { type: Boolean, default: false }
})
const visible = ref(props.abierto)
</script>

<template>
  <section class="desplegable" :class="{ plano, abierto: visible }">
    <button type="button" class="cabecera" :aria-expanded="visible" @click="visible = !visible">
      <span class="titulo"><span v-if="icono" class="icono">{{ icono }}</span>{{ titulo }}<template v-if="resumen"> · {{ resumen }}</template></span>
      <span class="flecha" aria-hidden="true">{{ visible ? '▴' : '▾' }}</span>
    </button>
    <div v-if="visible" class="cuerpo"><slot /></div>
  </section>
</template>

<style scoped>
.desplegable { background: var(--panel); border: 1px solid var(--borde); border-radius: 18px; margin-bottom: 12px; backdrop-filter: blur(6px); }
.desplegable.plano { background: none; border: 0; border-radius: 0; margin-bottom: 0; backdrop-filter: none; }
.cabecera { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 16px; min-height: 56px; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; text-align: left; }
.plano .cabecera { padding: 10px 0; min-height: 44px; color: var(--acento-claro); }
.icono { margin-right: 10px; }
.flecha { color: var(--acento-claro); }
.cuerpo { padding: 0 16px 16px; }
.plano .cuerpo { padding: 0 0 8px; }
</style>
