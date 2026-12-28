<script setup>
import { presentationName } from '@/utils/presentations'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { lowStock, normalize } from '@/utils/status'
import StatusPill from '@/components/StatusPill.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { formatCurrency } from '@/utils/formatters'
import { toErrorMessage } from '@/lib/api'
import { formatProductTags } from '@/utils/productTags'

const auth = useAuthStore()
const admin = useAdminStore()

const loading = ref(false)
const errorMessage = ref('')
const actionError = ref('')
const actionLoadingId = ref('')
const products = ref([])
const search = ref('')
const route = useRoute()
const router = useRouter()
const statusFilter = ref(route.query.status || 'all')
const stock = ref(route.query.stock || 'all')
function clearFilters() {
  search.value = ''
  stock.value = statusFilter.value = 'all'
  router.replace('/products')
}

const loadProducts = async () => {
  if (!auth.isAuthenticated) return

  loading.value = true
  errorMessage.value = ''

  try {
    const payload = await admin.authorizedRequest('/admin/products')
    products.value = Array.isArray(payload) ? payload : []
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron cargar los productos.')
  } finally {
    loading.value = false
  }
}

watch(
  () => admin.requestScopeKey,
  () => {
    void loadProducts()
  },
  { immediate: true },
)



const totalStock = (product) =>
  (product.variants || []).reduce((sum, variant) => sum + Number(variant.availableStock || 0), 0)

const filteredProducts = computed(() => {
  const needle = normalize(search.value)

  return products.value.filter((product) => {
    const matchesStatus = statusFilter.value === 'all' || product.status === statusFilter.value
    if (!matchesStatus) return false

    if (stock.value === 'low' && !lowStock(product)) return false
    if (stock.value === 'empty' && totalStock(product) > 0) return false
    if (!needle) return true

    const candidate = [
      product.title,
      product.brand,
      product.category?.name,
      formatProductTags(product.tags),
      ...(product.variants || []).flatMap(v => [v.sku,v.barcode]),
      product.description,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return normalize(candidate).includes(needle)
  })
})

const toggleActive = async (product) => {
  actionLoadingId.value = product.id
  actionError.value = ''

  try {
    await admin.authorizedRequest(`/admin/products/${product.id}`, {
      method: 'PATCH',
      body: {
        status: product.status === 'active' ? 'archived' : 'active',
      },
    })

    await loadProducts()
  } catch (error) {
    actionError.value = toErrorMessage(error, 'No se pudo actualizar el producto.')
  } finally {
    actionLoadingId.value = ''
  }
}
</script>

<template>
  <PageHeader title="Productos" description="Busca por nombre, marca, categoría o código de cualquier presentación.">
    <template #actions>
      <RouterLink class="btn btn-primary" :to="{ name: 'product-create' }">Agregar producto</RouterLink>
    </template>
  </PageHeader>

  <div v-if="errorMessage" class="status-message status-message--error fade-in">{{ errorMessage }}</div>
  <div v-if="actionError" class="status-message status-message--error fade-in">{{ actionError }}</div>

  <section class="panel fade-in">
    <div class="field-grid filters">
      <label class="field">
        <span>Buscar</span>
        <input v-model.trim="search" type="search" placeholder="Nombre, SKU o código de barras" />
      </label>

      <label class="field">
        <span>Estado</span>
        <select v-model="statusFilter">
          <option value="all">Todos</option>
          <option value="active">Activo</option>
          <option value="draft">Borrador</option>
          <option value="archived">Archivado</option>
        </select>
      </label>
      <label class="field">Inventario
        <select v-model="stock">
          <option value="all">Todos</option>
          <option value="low">Menos de 5 por variante activa</option>
          <option value="empty">Sin existencias</option>
        </select>
      </label>
      <button class="btn btn-ghost" :disabled="!search && stock==='all' && statusFilter==='all'" @click="clearFilters">Limpiar filtros</button>
    </div>
  </section>

  <section v-if="loading" class="panel fade-in">
    <p class="muted">Cargando productos...</p>
  </section>

  <section v-else class="panel fade-in">
    <p class="results" role="status">{{ filteredProducts.length }} de {{ products.length }} productos</p>
    <div v-if="filteredProducts.length" class="table-wrap">
      <table class="table responsive">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Presentaciones y precios</th>
            <th>Unidades</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="product in filteredProducts" :key="product.id">
            <td>
              <strong>{{ product.title }}</strong>
              <small class="muted">{{ [product.brand,product.category?.name].filter(Boolean).join(' · ') }}</small>
              <small v-if="product.tags?.length">{{ formatProductTags(product.tags) }}</small>
            </td>
            <td>
              <div v-for="v in product.variants" :key="v.id" class="variant">
                <span>{{ [presentationName(v), v.sku].filter(Boolean).join(" · ") }}{{ v.isActive === false ? ' (inactiva)' : '' }}</span>
                <b>{{ formatCurrency(v.price) }}</b>
                <span :class="{'pill pill--warn': v.availableStock < 5}">{{ v.availableStock ?? '—' }} uds.</span>
              </div>
              <span v-if="!product.variants?.length">Sin presentaciones</span>
            </td>
            <td data-label="Total de unidades">{{ totalStock(product) }}</td>
            <td data-label="Estado"><StatusPill :value="product.status" /></td>
            <td>
              <div class="actions-row">
                <RouterLink class="btn btn-ghost" :to="{ name: 'product-edit', params: { id: product.id } }">
                  Editar
                </RouterLink>
                <button
                  class="btn btn-ghost"
                  type="button"
                  :disabled="actionLoadingId === product.id"
                  @click="toggleActive(product)"
                >
                  {{ product.status === 'active' ? 'Archivar' : product.status === 'draft' ? 'Publicar' : 'Reactivar' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">No hay productos que coincidan con el filtro actual.</div>
  </section>
</template>

<style scoped>
.variant { display:flex; align-items:center; gap:8px; justify-content:space-between; flex-wrap:wrap; width:100%; padding:4px 0; font-size:12px }
.variant span:first-child {flex:1; min-width:78px; color:var(--muted)}
.variant span:last-child {min-width:55px;text-align:right}
</style>
