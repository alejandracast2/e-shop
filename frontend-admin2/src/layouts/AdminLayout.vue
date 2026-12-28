<script setup>
import { ref } from 'vue'
import AdminSidebar from '@/components/AdminSidebar.vue'
import AdminTopbar from '@/components/AdminTopbar.vue'
import { useAdminStore } from '@/stores/admin'

const menu = ref(null)
const admin = useAdminStore()
</script>

<template>
  <div class="admin-shell">
    <AdminSidebar class="desktop-nav" />
    <dialog ref="menu" aria-label="Navegación" @click.self="menu.close()">
      <AdminSidebar @close="menu.close()" />
    </dialog>
    <div class="admin-content">
      <AdminTopbar @menu="menu.showModal()" />
      <main class="admin-main">
        <RouterView :key="admin.requestScopeKey" />
      </main>
    </div>
  </div>
</template>

<style scoped>
dialog { border:0; margin:0; padding:0; width:min(300px,92vw); max-height:100dvh }
dialog::backdrop { background:#07183280 }
@media(max-width:920px){ .desktop-nav { display:none } }
</style>
