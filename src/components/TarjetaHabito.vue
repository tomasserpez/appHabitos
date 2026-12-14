<script setup>
defineProps({
  titulo: { type: String, required: true },
  resumen: { type: String, required: true },
  porcentaje: { type: Number, default: 0 },
  cumplida: { type: Boolean, default: false }
})
defineEmits(['abrir'])
</script>

<template>
  <button class="tarjeta" :class="{ cumplida }" type="button" @click="$emit('abrir')">
    <span class="titulo">{{ titulo }}</span>
    <span class="resumen">{{ resumen }}</span>
    <span class="barra"><span class="relleno" :style="{ width: porcentaje + '%' }" /></span>
  </button>
</template>

<style scoped>
.tarjeta { display: flex; flex-direction: column; gap: 6px; padding: 16px; border: 0; border-radius: 16px; background: var(--panel); color: inherit; text-align: left; font: inherit; }
.tarjeta.cumplida { background: var(--ok-panel); }
.titulo { font-size: 1.1rem; font-weight: 600; }
.resumen { opacity: .8; }
.barra { height: 8px; border-radius: 4px; background: var(--fondo-hoja); overflow: hidden; }
.relleno { display: block; height: 100%; background: var(--acento); transition: width .4s; }
.cumplida .relleno { background: var(--ok); }
</style>
