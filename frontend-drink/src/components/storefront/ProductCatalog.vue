<script setup>
import { computed, ref } from 'vue'
import ProductCatalogGrid from './ProductCatalogGrid.vue'
import { useStorefrontCartStore } from '../../stores/storefrontCart'
import { useStorefrontUiStore } from '../../stores/storefrontUi'

defineProps({ title: String, products: Array, loading: Boolean })
const cart = useStorefrontCartStore()
const ui = useStorefrontUiStore()
const added = computed(() => cart.cartItems.map(item => item.variantId))
const rail = ref(null)
function slide(direction) {
  const grid = rail.value.querySelector('.catalog-grid')
  grid?.scrollBy({left: direction * grid.clientWidth * .85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})
}
async function add({ product, quantity }) {
  const next = await cart.addProductToCart(product, quantity)
  if (next?.id) {
    ui.showToast(`${quantity} × ${product.title} se agregó a la canasta`)
    ui.openCart()
  }
}
</script>

<template>
  <section ref="rail" class="rail" :class="{ compact: products.length <= 2, three: products.length === 3 }" :aria-label="title">
    <header>
      <h2>{{ title }}</h2>
      <RouterLink to="/products">Ver catálogo →</RouterLink>
      <div v-if="products.length > 3" class="controls" :class="{ tablet: products.length === 4 }">
        <button aria-label="Productos anteriores" @click="slide(-1)">←</button>
        <button aria-label="Productos siguientes" @click="slide(1)">→</button>
      </div>
    </header>
    <div v-if="loading" class="loading" role="status" aria-label="Cargando productos"><i v-for="i in 4" :key="i"></i></div>
    <ProductCatalogGrid v-else :products="products" :cart-loading="cart.loading"
      :added-variant-ids="added" @add-to-cart="add" />
  </section>
</template>

<style scoped>
header,.controls{display:flex;align-items:center;gap:10px}
header{margin-bottom:20px;flex-wrap:wrap}
h2{flex:1;margin:0;font:700 clamp(26px,3vw,40px)/1.2 var(--font-display);letter-spacing:-.04em}
header a{color:var(--wine-2);font-weight:700;font-size:14px}
.controls button{border:1px solid var(--line);border-radius:50%;width:42px;height:42px;font-size:20px}
.controls button:hover{background:var(--wine-3);color:white}
.rail :deep(.catalog-grid),.loading{display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:calc((100% - 54px)/4);gap:18px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:var(--bone-3) transparent;padding-bottom:10px}
.rail :deep(.product-card){scroll-snap-align:start;border-radius:18px}
.loading i{height:350px;background:var(--bone-4);border-radius:18px}
@media(prefers-reduced-motion:no-preference){.loading i{animation:pulse 1s alternate infinite}}
@keyframes pulse{to{opacity:.4}}
@media(min-width:1051px){
  .controls.tablet{display:none}
  .three :deep(.catalog-grid){grid-auto-columns:calc((100% - 36px)/3)}
}
@media(min-width:901px){
  .compact :deep(.catalog-grid){grid-auto-columns:calc((100% - 18px)/2)}
  .compact :deep(.product-card){display:grid;grid-template-columns:46% 1fr;grid-template-rows:auto 1fr auto;column-gap:20px;align-items:start}
  .compact :deep(.product-visual){grid-row:1/4;margin:0;height:245px}
  .compact :deep(.pprice){margin-top:20px;padding-right:26px;flex-wrap:wrap}
  .compact :deep(.pname){margin:4px 0 12px}
  .compact :deep(.pactions){width:100%}
  .compact :deep(.product-card:only-child){grid-column:span 2;width:min(100%,690px);justify-self:center}
}
@media(max-width:1050px){.rail :deep(.catalog-grid),.loading{grid-auto-columns:calc((100% - 36px)/3)}}
@media(max-width:760px){
  .rail :deep(.catalog-grid),.loading{grid-auto-columns:clamp(155px,45%,235px);gap:10px}
  header a{font-size:12px}
  .controls{display:none}
}
</style>
