<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStorefrontAuthStore } from '../stores/storefrontAuth'
import { useStorefrontCategoriesStore } from '../stores/storefrontCategories'
import { useStorefrontCartStore } from '../stores/storefrontCart'
import { useStorefrontUiStore } from '../stores/storefrontUi'
import { useStorefrontCatalogStore } from '../stores/storefrontCatalog'

const route = useRoute()
const router = useRouter()
const auth = useStorefrontAuthStore()
const categories = useStorefrontCategoriesStore()
const cart = useStorefrontCartStore()
const ui = useStorefrontUiStore()
const catalog = useStorefrontCatalogStore()
const menu = ref(null)
const peso = new Intl.NumberFormat('es-CO', {style:'currency',currency:'COP',maximumFractionDigits:0})
const items = [
  ['home', 'Inicio', 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
  ['products', 'Categorías', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['favorites', 'Favoritos', 'M12 21 3.5 12C-2 5 7 0 12 6c5-6 14-1 8.5 6Z'],
  ['cart', 'Carrito', 'M2 3h3l3 13h11l3-9H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0'],
  ['account', 'Mi cuenta', 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 1 1 16 0'],
]
const active = computed(() => ['orders','addresses'].includes(route.name) ? 'account' : route.name)

function navigate(name) {
  if (name === 'products') return menu.value.showModal()
  if (name === 'cart') return ui.openCart()
  if (name === 'account' && !auth.isAuthenticated) return ui.openAccountModal()
  router.push({ name })
}

function select(id) {
  menu.value.close()
  catalog.setSearchQuery('')
  catalog.debouncedSearch = ''
  router.push({ name: 'products', query: id ? { category: id } : {} })
}

defineExpose({ open: () => menu.value.showModal() })
</script>

<template>
  <nav class="mobile-tabs" aria-label="Navegación principal">
    <button v-for="[name, title, path] in items" :key="name" :aria-current="active === name ? 'page' : undefined"
      :aria-label="name === 'cart' ? 'Carrito, total ' + peso.format(cart.total) : title" @click="navigate(name)">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="path"/></svg>
      {{ name === 'cart' && cart.cartCount ? peso.format(cart.total) : title }}
      <b v-if="name === 'cart' && cart.cartCount">{{ cart.cartCount }}</b>
    </button>
  </nav>
  <dialog ref="menu" class="mobile-sheet" aria-label="Categorías" @click.self="menu.close()">
    <div>
      <header><h2>Categorías</h2><button aria-label="Cerrar categorías" @click="menu.close()">×</button></header>
      <button class="all" @click="select()">Todo el catálogo <span>→</span></button>
      <p v-if="categories.loading">Cargando categorías…</p>
      <p v-else-if="categories.error" role="alert">{{ categories.error }}</p>
      <template v-for="root in categories.rootCategories" :key="root.id">
        <details v-if="root.children?.length" :open="categories.getRootCategoryId(catalog.activeCategoryId) === root.id">
          <summary>{{ root.name }}</summary>
          <button @click="select(root.id)">Ver todo en {{ root.name }}</button>
          <button v-for="child in root.children" :key="child.id" @click="select(child.id)">{{ child.name }}</button>
        </details>
        <button v-else @click="select(root.id)">{{ root.name }}</button>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.mobile-tabs { display:none }
@media(max-width:900px){
  .mobile-tabs { position:fixed; z-index:45; inset:auto 0 0; display:grid; grid-template-columns:1fr 1fr 1fr 1.2fr 1fr; background:var(--white); border-top:1px solid var(--line); box-shadow:0 -5px 20px #41120e09; padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left) }
  .mobile-tabs button { display:grid; justify-items:center; align-content:center; gap:4px; position:relative; color:var(--text-secondary); padding:0; height:64px; font-size:clamp(10px,2.7vw,12px); font-weight:700 }
  .mobile-tabs button[aria-current] { color:var(--wine); font-weight:800 }
  .mobile-tabs button[aria-current]::before { content:''; position:absolute; top:0; width:32px; height:3px; border-radius:0 0 5px 5px; background:currentColor }
  b { position:absolute; left:54%; top:4px; background:var(--wine); color:white; font-size:10px; border-radius:12px; padding:1px 5px }
}
.mobile-sheet div > button, details button, summary { display:flex; justify-content:space-between; align-items:center; min-height:48px; width:100%; border-top:1px solid var(--line-2); padding:0 6px; font:700 15px var(--font-sans); cursor:pointer }
.all, details[open] summary { color:var(--wine) }
details button { padding-left:24px; font-weight:500 }
summary::after { content:'+'; font-size:20px }
details[open] summary::after { content:'−' }
</style>
