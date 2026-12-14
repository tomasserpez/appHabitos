<script setup>
defineProps({ activo: { type: Boolean, default: true } })

// Generador pseudoaleatorio con semilla: el cielo es siempre el mismo.
function azar(semilla) {
  let a = semilla
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function estrellas(cantidad, semilla, colores) {
  const r = azar(semilla)
  return Array.from({ length: cantidad }, () => {
    const color = colores[Math.floor(r() * colores.length)]
    return `${Math.floor(r() * 100)}vw ${Math.floor(r() * 100)}vh ${color}`
  }).join(',')
}
const capas = [
  { clase: 'lejana', sombra: estrellas(90, 11, ['#ffffff', '#cfd8ff']) },
  { clase: 'media', sombra: estrellas(40, 23, ['#ffffff', '#ffd6f5', '#d6f1ff']) },
  { clase: 'cercana', sombra: estrellas(14, 37, ['#ffffff', '#ff9be8', '#8fe3ff']) }
]
</script>

<template>
  <div class="espacio" :class="{ quieto: !activo }" aria-hidden="true">
    <div class="nebulosa n-a" />
    <div class="nebulosa n-b" />
    <div class="nebulosa n-c" />
    <div class="planeta" />
    <div v-for="c in capas" :key="c.clase" class="capa" :class="c.clase" :style="{ '--sombra': c.sombra }" />
    <div class="fugaz f1" />
    <div class="fugaz f2" />
  </div>
</template>

<style scoped>
.espacio { position: fixed; inset: 0; overflow: hidden; z-index: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 0%, #170d3d 0%, #060416 70%); }
.nebulosa { position: absolute; border-radius: 50%; will-change: transform; }
.n-a { width: 120vw; height: 90vh; left: -40vw; top: -20vh; background: radial-gradient(closest-side, rgba(139, 92, 246, .38), transparent); animation: deriva-a 48s ease-in-out infinite alternate; }
.n-b { width: 110vw; height: 80vh; right: -50vw; top: 30vh; background: radial-gradient(closest-side, rgba(255, 107, 214, .24), transparent); animation: deriva-b 62s ease-in-out infinite alternate; }
.n-c { width: 130vw; height: 90vh; left: -30vw; bottom: -40vh; background: radial-gradient(closest-side, rgba(56, 160, 255, .26), transparent); animation: deriva-a 70s ease-in-out infinite alternate-reverse; }
.planeta { position: absolute; width: 38vw; height: 38vw; right: -12vw; bottom: 22vh; border-radius: 50%; background: radial-gradient(circle at 30% 28%, #c9a7ff, #5b3fb8 45%, #1a0f4a 78%); box-shadow: 0 0 40px rgba(150, 110, 255, .35), inset -12px -8px 24px rgba(0, 0, 0, .55); opacity: .7; animation: flota 24s ease-in-out infinite alternate; }
.planeta::after { content: ''; position: absolute; left: -22%; right: -22%; top: 42%; height: 16%; border-radius: 50%; border: 2px solid rgba(220, 200, 255, .45); transform: rotate(-16deg); }
.capa { position: absolute; left: 0; top: 0; width: 1px; height: 1px; border-radius: 50%; box-shadow: var(--sombra); will-change: transform; }
.capa::after { content: ''; position: absolute; left: 0; top: 100vh; width: 1px; height: 1px; border-radius: 50%; box-shadow: var(--sombra); }
.lejana { animation: sube 140s linear infinite; }
.media { width: 2px; height: 2px; animation: sube 90s linear infinite, titila 4s ease-in-out infinite; }
.media::after { width: 2px; height: 2px; }
.cercana { width: 3px; height: 3px; animation: sube 55s linear infinite, titila 2.4s ease-in-out infinite; }
.cercana::after { width: 3px; height: 3px; }
.fugaz { position: absolute; width: 110px; height: 2px; background: linear-gradient(90deg, rgba(255, 255, 255, .95), transparent); transform: rotate(-30deg); opacity: 0; }
.f1 { left: 70vw; top: 8vh; animation: cruza 9s ease-in 2s infinite; }
.f2 { left: 95vw; top: 40vh; animation: cruza 13s ease-in 7s infinite; }
.quieto *, .quieto { animation: none !important; }
.quieto .fugaz { display: none; }

@keyframes sube { to { transform: translateY(-100vh); } }
@keyframes titila { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
@keyframes deriva-a { to { transform: translate(14vw, 10vh) scale(1.15); } }
@keyframes deriva-b { to { transform: translate(-16vw, -8vh) scale(1.2); } }
@keyframes flota { to { transform: translate(-6vw, -4vh) rotate(8deg); } }
@keyframes cruza { 0% { opacity: 0; transform: translate(0, 0) rotate(-30deg); } 4% { opacity: 1; } 12% { opacity: 0; transform: translate(-110vw, 60vh) rotate(-30deg); } 100% { opacity: 0; transform: translate(-110vw, 60vh) rotate(-30deg); } }

@media (prefers-reduced-motion: reduce) {
  .espacio *, .espacio { animation: none !important; }
  .fugaz { display: none; }
}
</style>
