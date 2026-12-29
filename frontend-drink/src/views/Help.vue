<script setup>
import { whatsapp } from '../lib/contact'
const faqs = [
  ['¿A dónde hacen domicilios?', 'Entregamos en Bucaramanga y Floridablanca, Santander. El envío cuesta $11.000 y es gratis en compras desde $180.000.'],
  ['¿Cómo pago con Nequi?', 'Elige Nequi y confirma tu pedido. Transfiere el total al número que aparece en la confirmación y envía el comprobante junto con el número de pedido al WhatsApp indicado allí.'],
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
    <details>
      <summary>¿De dónde vienen las fotos de las categorías?</summary>
      <p>Estas imágenes de Wikimedia Commons se redimensionaron y convirtieron a WebP. La tienda muestra la botella de tequila con el fondo oculto. Cada versión conserva la licencia de su original.</p>
      <h2><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a></h2>
      <ul>
      <li>Ron · <a href="https://commons.wikimedia.org/wiki/File:Rum_Berm%C3%BAdez_Don_Armando.png">Rum Bermúdez Don Armando</a> de Aquilesbi</li>
      <li>Whisky · <a href="https://commons.wikimedia.org/wiki/File:A_bottle_of_Trey_Herring%27s_Carolina_Bourbon.png">A bottle of Trey Herring's Carolina Bourbon</a> de Catalin Siclitaru</li>
      <li>Vodka · <a href="https://commons.wikimedia.org/wiki/File:Barska_Premium_vodka.png">Barska Premium vodka</a> de GyteLio</li>
      <li>Tequila · <a href="https://commons.wikimedia.org/wiki/File:Reposado---Bottle-Only-2.jpg">Reposado---Bottle-Only-2</a> de Zmrussell</li>
      <li>Cervezas · <a href="https://commons.wikimedia.org/wiki/File:Balashi_bottle.png">Balashi bottle</a> de Minasaralar</li>
      </ul>
      <h2><a href="https://creativecommons.org/licenses/by-sa/3.0/deed.es">CC BY-SA 3.0</a></h2>
      <ul><li>Vinos · <a href="https://commons.wikimedia.org/wiki/File:ANGELUS%2789.png">ANGELUS'89</a> de Angelus</li></ul>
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
details a { color:var(--wine); overflow-wrap:anywhere }
.help > a { display:inline-block; margin-top:28px; padding:12px 18px; background:var(--text-accent); color:var(--ink); border-radius:8px; font-weight:800 }
</style>
