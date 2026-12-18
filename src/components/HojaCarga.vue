<script setup>
defineProps({ titulo: { type: String, required: true } })
defineEmits(['cerrar'])
</script>

<template>
  <!-- Va al <body> para quedar por encima de la barra inferior, que está fuera de la pantalla principal. -->
  <Teleport to="body">
    <div class="fondo" @click.self="$emit('cerrar')">
      <section class="hoja" role="dialog" :aria-label="titulo">
        <header>
          <h2>{{ titulo }}</h2>
          <button type="button" class="cerrar" aria-label="Cerrar" @click="$emit('cerrar')">✕</button>
        </header>
        <slot />
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.fondo { position: fixed; inset: 0; z-index: 20; background: rgba(0,0,0,.55); display: flex; align-items: flex-end; }
.hoja { width: 100%; max-height: 90vh; overflow-y: auto; background: var(--fondo-hoja); border-radius: 20px 20px 0 0; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); box-sizing: border-box; }
header { display: flex; justify-content: space-between; align-items: center; }
h2 { margin: 0; font-size: 1.2rem; }
.cerrar { border: 0; background: none; color: inherit; font-size: 1.3rem; padding: 8px; }
</style>
