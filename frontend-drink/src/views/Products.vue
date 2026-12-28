<script setup>
import { matchOptions } from '../lib/presentations'
import { rememberProduct } from '../lib/recentProducts'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'

import ProductCatalogGrid from '../components/storefront/ProductCatalogGrid.vue'
import { useStorefrontCartStore } from '../stores/storefrontCart'
import { useStorefrontCatalogStore } from '../stores/storefrontCatalog'
import { useStorefrontCategoriesStore } from '../stores/storefrontCategories'
import { useStorefrontProductsStore } from '../stores/storefrontProducts'
import { useStorefrontUiStore } from '../stores/storefrontUi'

const cartStore = useStorefrontCartStore()
const catalogStore = useStorefrontCatalogStore()
const categoriesStore = useStorefrontCategoriesStore()
const productsStore = useStorefrontProductsStore()
const uiStore = useStorefrontUiStore()

const { loading: cartLoading } = storeToRefs(cartStore)
const { activeCategoryId, debouncedSearch, sortKey } = storeToRefs(catalogStore)
const { catalogProducts, loadingProducts, productsError } = storeToRefs(productsStore)

const route = useRoute()
const router = useRouter()
const filters = ref(null)
const pendingCategory = ref('')
const pendingSort = ref('')
const onlyDiscounts = ref(false)
const pendingDiscounts = ref(false)

const draft = ref({})
const brands = computed(() => [...new Set(catalogProducts.value.map(p => p.brand).filter(Boolean))].sort())
const sizes = computed(() => [...new Set(catalogProducts.value.flatMap(p => p.options.map(v => v.presentation)))]
  .sort((a,b) => a.localeCompare(b, 'es', { numeric:true })))
const applied = computed(() => {
  const {size, min, max} = route.query
  return { size, min, max }
})
const hasFilters = computed(() => brand.value || Object.values(applied.value).some(Boolean) || onlyDiscounts.value)

function openFilters() {
  draft.value = {brand:brand.value, size:'', ...Object.fromEntries(Object.entries(applied.value).filter(([,v]) => v))}
  pendingCategory.value = activeCategoryId.value
  pendingSort.value = sortKey.value
  pendingDiscounts.value = onlyDiscounts.value
  filters.value.showModal()
}

function applyFilters() {
  catalogStore.setSortKey(pendingSort.value)
  onlyDiscounts.value = pendingDiscounts.value
  const query = {}
  for (const [key,value] of Object.entries(draft.value)) {
    if (value !== '' && value != null) query[key] = String(value)
  }
  if (pendingCategory.value) query.category = pendingCategory.value
  if (catalogStore.searchQuery.trim()) query.q = catalogStore.searchQuery.trim()
  router.replace({ name: 'products', query })
  filters.value.close()
}
const selectedProductId = computed(() => route.query.product || '')
watch(() => route.query, (query, previous) => {
  if (route.name !== 'products') return
  if (query.product) onlyDiscounts.value = false
  catalogStore.selectCategory(query.category || '')
  if ((previous?.product || previous?.brand) && !query.product && !query.brand && catalogStore.searchQuery) return
  const search = typeof query.q === 'string' ? query.q : ''
  catalogStore.setSearchQuery(search)
  catalogStore.debouncedSearch = search
}, { immediate: true })

const sortOptions = [
  { id: 'featured', label: 'Destacados' },
  { id: 'price-asc', label: 'Precio menor' },
  { id: 'price-desc', label: 'Precio mayor' },
  { id: 'title', label: 'Nombre' },
]

const activeCategoryName = computed(() =>
  categoriesStore.getCategoryName(activeCategoryId.value),
)

const brand = computed(() => typeof route.query.brand === 'string' ? route.query.brand : '')
watch([selectedProductId, catalogProducts], ([id, items]) => {
  if (id && items.some(p => p.id === id)) rememberProduct(id)
}, { immediate: true })

const sortedProducts = computed(() => {
  if (selectedProductId.value) return catalogProducts.value.filter(item => item.id === selectedProductId.value)
  const list = catalogProducts.value.map(item => matchOptions(item, applied.value)).filter(Boolean).filter(item => (!brand.value || item.brand === brand.value) && (!onlyDiscounts.value || item.discountPercent > 0))

  if (sortKey.value === 'price-asc') {
    list.sort((left, right) => left.price - right.price)
  } else if (sortKey.value === 'price-desc') {
    list.sort((left, right) => right.price - left.price)
  } else if (sortKey.value === 'title') {
    list.sort((left, right) => left.title.localeCompare(right.title, 'es'))
  }

  return list
})



watch([activeCategoryId, debouncedSearch], ([categoryId, search]) => {
  void productsStore.loadProducts({
    categoryId: categoryId || undefined,
    search: search || undefined,
  })
}, { immediate: true })

onMounted(() => {
  void categoriesStore.loadCategories()
})

function handleSortChange(event) {
  catalogStore.setSortKey(event.target.value)
}

async function handleAddToCart({ product, quantity }) {
  const nextCart = await cartStore.addProductToCart(product, quantity)

  if (nextCart?.id && !cartStore.error) {
    uiStore.showToast(`${quantity} x ${product.title} fue agregado a la canasta`)
  } else {
    uiStore.showToast(cartStore.error || 'No pudimos agregar el producto')
  }
}
</script>

<template>
  <section class="catalog" id="catalogo">
    <div class="catalog-header">
      <div>
        <p class="eyebrow">La tienda</p>
        <h2>{{ selectedProductId ? 'Producto destacado' : brand || activeCategoryName }}</h2>
      </div>

      <RouterLink v-if="selectedProductId" to="/products">Ver todo el catálogo</RouterLink>
      <button v-else class="filters" @click="openFilters">
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M2 7h5m4 0h11M2 17h11m4 0h5"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></svg>
        Filtrar y ordenar
      </button>
      <label v-if="!selectedProductId" class="sort-control">
        <span>Ordenar por</span>
        <select
          :value="sortKey"
          @change="handleSortChange"
        >
          <option v-for="option in sortOptions" :key="option.id" :value="option.id">
            {{ option.label }}
          </option>
        </select>
      </label>
    </div>

    <button v-if="hasFilters && !selectedProductId" class="discount-chip" @click="onlyDiscounts = false; router.replace({name:'products'})">
      {{ sortedProducts.length }} resultados · Quitar filtros ×
    </button>
    <dialog ref="filters" class="mobile-sheet" aria-label="Filtrar y ordenar" @click.self="filters.close()">
      <div>
        <header><h2>Filtrar y ordenar</h2><button aria-label="Cerrar filtros" @click="filters.close()">×</button></header>
        <form @submit.prevent="applyFilters">
          <label>Categoría
            <select v-model="pendingCategory">
              <option value="">Todo el catálogo</option>
              <optgroup v-for="root in categoriesStore.rootCategories" :key="root.id" :label="root.name">
                <option :value="root.id">Todo en {{ root.name }}</option>
                <option v-for="child in root.children" :key="child.id" :value="child.id">{{ child.name }}</option>
              </optgroup>
            </select>
          </label>
          <label>Marca
            <select v-model="draft.brand">
              <option value="">Todas las marcas</option>
              <option v-for="name in brands" :key="name">{{ name }}</option>
            </select>
          </label>
          <label>Presentación
            <select v-model="draft.size">
              <option value="">Todas las presentaciones</option>
              <option v-for="size in sizes" :key="size">{{ size }}</option>
            </select>
          </label>
          <div class="prices">
            <label>Desde ($)<input type="number" inputmode="numeric" min="0" v-model="draft.min" placeholder="0"></label>
            <label>Hasta ($)<input type="number" inputmode="numeric" :min="draft.min || 0" v-model="draft.max" placeholder="Sin límite"></label>
          </div>
          <label>Ordenar por
            <select v-model="pendingSort">
              <option v-for="option in sortOptions" :key="option.id" :value="option.id">{{ option.label }}</option>
            </select>
          </label>
          <label><input type="checkbox" v-model="pendingDiscounts" /> Solo productos con descuento</label>
          <button type="submit">Aplicar filtros</button>
          <button type="button" @click="draft = {}; pendingCategory = ''; pendingSort = 'featured'; pendingDiscounts = false; applyFilters()">Limpiar filtros</button>
        </form>
      </div>
    </dialog>
    <ProductCatalogGrid
      :products="sortedProducts"
      :loading="loadingProducts"
      :error="productsError"
      :cart-loading="cartLoading"
      @add-to-cart="handleAddToCart"
    />
  </section>
</template>

<style scoped>
.catalog {
  display: grid;
  gap: 28px;
  margin:24px auto; max-width:1320px; padding-inline:20px; grid-template-columns:minmax(0,1fr);
}

.catalog-header {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  align-items: end;
}

.eyebrow {
  margin: 0 0 12px;
  color: var(--text-brand);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.24em;
  text-transform: uppercase;
}

.catalog-header h2 {
  margin: 0;
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: clamp(34px, 4vw, 46px);
  letter-spacing: -0.04em;
}

.sort-control {
  display: grid;
  gap: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.sort-control select {
  min-width: 180px;
  border: 1px solid rgba(18, 16, 15, 0.1);
  border-radius: 16px;
  background: #ffffff;
  color: var(--text-primary);
  padding: 12px 14px;
  font: inherit;
  letter-spacing: normal;
  text-transform: none;
}

@media (max-width: 760px) {
  .catalog-header {
    flex-direction: column;
    align-items: stretch;
  }

  .sort-control select {
    min-width: 100%;
  }
}

.discount-chip { justify-self:start; border-radius:20px; padding:10px 16px; background:var(--wine-wash); color:var(--wine-2) }
.filters { display:flex; align-items:center; gap:8px; border:1px solid var(--line); color:var(--wine); border-radius:8px; font-weight:700; padding:12px 16px }
.prices { display:grid; grid-template-columns:1fr 1fr; gap:12px }
.prices label { min-width:0 }
.prices input { display:block; width:100%; margin-top:6px; border:1px solid var(--line); border-radius:8px; padding:12px }
@media(min-width:901px) { .mobile-sheet { margin:auto; inset:0; border-radius:16px } }
.mobile-sheet form { display:grid; gap:15px }
.mobile-sheet label { font-size:14px; font-weight:700 }
.mobile-sheet input { accent-color:var(--wine) }
.mobile-sheet select { display:block; margin-top:6px; width:100%; background:white; color:var(--ink); border:1px solid var(--bone-3); border-radius:12px; padding:12px }
.mobile-sheet form button { min-height:46px; font-weight:800; color:var(--wine-2); border-radius:30px }
.mobile-sheet form button[type=submit] { background:var(--wine); color:white }
@media (max-width:900px){
  .catalog { margin:20px 12px;padding:0; gap:16px; grid-template-columns:minmax(0,1fr) }
  .catalog-header { gap:14px }
  .catalog-header h2 { font-size:30px; overflow-wrap:anywhere }
  .sort-control { display:none }
  .filters { display:flex; align-items:center; justify-content:center; gap:8px; min-height:44px; font-weight:800; color:var(--wine-2); border:1px solid var(--line); border-radius:22px; background:var(--white); padding:0 16px }
}
</style>
