<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useAdminStore } from '@/stores/admin'

const router = useRouter()
const auth = useAuthStore()
const admin = useAdminStore()

defineEmits(['menu'])
const storefront = import.meta.env.VITE_STOREFRONT_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000/' : '')

const selectedStoreId = computed({
  get: () => admin.selectedStore?.id || '',
  set: (value) => {
    void admin.switchStore(value)
  },
})

const canPickStore = computed(() => auth.canSwitchStores && admin.availableStores.length > 1)

const logout = async () => {
  admin.clearContext()
  auth.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-status">
      <button class="mobile-only btn btn-ghost" aria-label="Abrir menú" @click="$emit('menu')">☰</button>
      <strong>{{ $route.meta.title }}</strong>
    </div>
    <div class="topbar-actions">
      <label v-if="canPickStore" class="store-picker">
        <span class="muted">Tienda</span>
        <select v-model="selectedStoreId" :disabled="admin.loadingStores">
          <option value="" disabled>Selecciona una tienda</option>
          <option v-for="store in admin.availableStores" :key="store.id" :value="store.id">
            {{ store.name }}
          </option>
        </select>
      </label>

      <span class="username muted">{{ auth.displayName }}</span>
      <a v-if="storefront && admin.selectedStore?.slug === 'la-cantina'" :href="storefront" target="_blank" rel="noopener" class="shop">Ver tienda ↗</a>
      <button class="btn btn-ghost" type="button" @click="logout">Salir</button>
    </div>
  </header>
  <div v-if="admin.storeError" role="alert" class="status-message status-message--error">{{ admin.storeError }}</div>
</template>

<style scoped>
.shop { font-weight:800; color:var(--accent); white-space:nowrap }
.store-picker select { max-width:200px }
@media(max-width:920px){ .username,.store-picker span { display:none } .store-picker select{max-width:135px} }
@media(max-width:620px){.topbar-status strong {display:none} .topbar-actions{gap:7px} }
</style>
