<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRoute } from 'vue-router'
import { useAdminStore } from '@/stores/admin'

const route = useRoute()
const admin = useAdminStore()
defineEmits(['close'])
const auth = useAuthStore()
const groups = computed(() => [
  ['', [
    ['Inicio', '/', 'M3 10 12 3l9 7v11h-6v-7H9v7H3z'],
  ]],
  ['Ventas', [
    ['Pedidos','/orders','M4 7h16l1 14H3z M8 10V6a4 4 0 0 1 8 0v4'],
    ['Pagos','/payments','M2 5h20v14H2zM2 10h20M6 15h4'],
    ['Clientes','/customers','M3 21v-2a6 6 0 0 1 12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 6m1 4q4 1 3 7'],
  ]],
  ['Catálogo', [
    ['Productos','/products','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4l9 5'],
    ['Categorías','/categories','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    ['Tipos de producto','/product-types','M3 3h9l10 10-9 9L3 12zM7 7h1v1H7z'],
    ['Atributos','/attributes','M3 6h4m4 0h10M3 18h10m4 0h4M7 4h4v4H7zM13 16h4v4h-4z'],
  ]],
  ['Tienda en línea', [
    ...(admin.selectedStore?.slug === 'la-cantina' && auth.canManageInventory
      ? [['Recogida en tienda', '/recogida', 'M4 10v11h16V10M2 10l3-7h14l3 7H2M9 21v-7h6v7']] : []),
    ['Portada','/portada','M3 4h18v16H3zM3 9h18M10 9v11'],
    ['Banners','/banners','M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M8 8h1v1H8z'],
  ]],
])
</script>

<template>
  <aside class="sidebar">
    <div class="brand">
      <img src="/cantina.svg" width="42" alt="">
      <div><strong>{{ admin.activeStoreLabel }}</strong><small>Administración</small></div>
      <button class="mobile-only" aria-label="Cerrar menú" @click="$emit('close')">×</button>
    </div>
    <nav aria-label="Menú principal">
      <section v-for="[group,items] in groups" :key="group">
        <h2 v-if="group">{{ group }}</h2>
        <RouterLink v-for="[label,path,icon] in items" :key="path" :to="path"
          :class="{current:route.path === path || route.path.startsWith(path+'/')}" @click="$emit('close')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icon"/></svg>{{ label }}
        </RouterLink>
      </section>
    </nav>
  </aside>
</template>

<style scoped>
.sidebar { position:sticky; top:0; height:100dvh; overflow:auto; padding:22px 14px; background:#092656; color:white }
.brand { padding:0 6px 20px; border-bottom:1px solid #ffffff29; margin-bottom:18px; overflow-wrap:anywhere }
.brand strong { font-size:17px }
small { display:block; margin-top:2px; color:#c2d4ee }
h2 { color:#a6bee0; margin:23px 12px 7px; font-size:11px; letter-spacing:.12em; text-transform:uppercase }
a { display:flex; align-items:center; gap:13px; min-height:43px; margin-block:2px; padding:9px 12px; border-radius:7px; color:#e6efff; font-size:14px; font-weight:600 }
a:hover { background:#ffffff16 }
.current { background:#194888; box-shadow:inset 3px 0 #ffca28; color:white }
svg { width:19px; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linejoin:round; stroke-linecap:round }
.current svg { color:#ffca28 }
button { background:none; color:white; margin-left:auto; font-size:26px }
</style>
