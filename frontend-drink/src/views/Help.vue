<script setup>
import { whatsapp } from '../lib/contact'
const faqs = [
  ['¿A dónde hacen domicilios?', 'Entregamos en Bucaramanga y Floridablanca, Santander. El envío cuesta $11.000 y es gratis en compras desde $180.000.'],
  ['¿Cómo pago con Nequi?', 'Elige Nequi al finalizar la compra y transfiere al 315 721 0552. Envía el comprobante y el número de pedido al WhatsApp 318 779 7061 para que validemos el pago antes del envío.'],
  ['¿Dónde consulto mi pedido?', 'Inicia sesión con la cuenta que usaste para comprar y entra en Mi cuenta → Mis pedidos para consultar su estado.'],
]
</script>

<template>
  <main class="help">
    <h1>Preguntas frecuentes</h1>
    <details v-for="[question,answer] in faqs" :key="question">
      <summary>{{ question }}</summary>
      <p>{{ answer }}</p>
    </details>
    <a :href="whatsapp" target="_blank" rel="noopener">Hablar por WhatsApp →</a>
  </main>
</template>

<style scoped>
.help { max-width:780px; margin:40px auto; padding:0 20px 60px }
h1 { font:800 clamp(26px,4vw,38px) var(--font-display); color:var(--ink) }
details { border-bottom:1px solid var(--line) }
summary { cursor:pointer; font-weight:700; padding:18px 0 }
p { margin:0 0 20px; color:var(--ink-3) }
a { display:inline-block; margin-top:28px; padding:12px 18px; background:var(--text-accent); color:var(--ink); border-radius:8px; font-weight:800 }
</style>
