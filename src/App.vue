<script setup>
import { hoyISO } from './utils/fecha.js'
</script>

<template>
  <main class="app">
    <h1>appHabitos</h1>
    <p>Hoy: {{ hoyISO() }}</p>
  </main>
</template>

<style>
body { margin: 0; font-family: -apple-system, system-ui, sans-serif; background: #1e1b2e; color: #f1eefc; }
.app { padding: env(safe-area-inset-top) 16px 16px; }
</style>
