<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { storefrontEnvironment, storefrontRequest } from '../../lib/storefrontApi'
import { useStorefrontBannersStore } from '../../stores/storefrontBanners'
import BannerCard from './BannerCard.vue'
import ProductCatalogGrid from './ProductCatalogGrid.vue'
import { useStorefrontCartStore } from '../../stores/storefrontCart'
import { useStorefrontCatalogStore } from '../../stores/storefrontCatalog'
import { useStorefrontCategoriesStore } from '../../stores/storefrontCategories'
import { useStorefrontProductsStore } from '../../stores/storefrontProducts'
import { useStorefrontUiStore } from '../../stores/storefrontUi'

const cartStore = useStorefrontCartStore()
const catalogStore = useStorefrontCatalogStore()
const categoriesStore = useStorefrontCategoriesStore()
const productsStore = useStorefrontProductsStore()
const uiStore = useStorefrontUiStore()

const { loading: cartLoading, cartItems } = storeToRefs(cartStore)
const { activeCategoryId, debouncedSearch } = storeToRefs(catalogStore)
const { catalogProducts, loadingProducts, productsError } = storeToRefs(productsStore)

const banners = useStorefrontBannersStore()
const secondary = computed(() => banners.banners.filter(b => b.placement === 'secondary'))
const info = computed(() => banners.banners.filter(b => b.placement === 'info'))
const bestIds = ref([])
const best = computed(() => bestIds.value.map(id => catalogProducts.value.find(p => p.id === id)).filter(Boolean))
const featured = computed(() => best.value.length ? best.value : catalogProducts.value.slice(0, 4))
const recommendations = computed(() => catalogProducts.value.filter(p => !featured.value.includes(p))
  .sort((a, b) => Number(b.isNew) - Number(a.isNew)).slice(0, 4))

const addedVariantIds = computed(() =>
  cartItems.value.map((item) => item.variantId).filter(Boolean),
)

watch([activeCategoryId, debouncedSearch], ([categoryId, search]) => {
  void productsStore.loadProducts({
    categoryId: categoryId || undefined,
    search: search || undefined,
  })
}, { immediate: true })

onMounted(() => {
  void categoriesStore.loadCategories()
  storefrontRequest('/storefront/best-sellers').then(ids => { bestIds.value = ids }).catch(() => { bestIds.value = [] })
})

async function handleAddToCart({ product, quantity }) {
  const nextCart = await cartStore.addProductToCart(product, quantity)

  if (nextCart?.id) {
    uiStore.showToast(`${quantity} x ${product.title} fue agregado a la canasta`)
    uiStore.openCart()
  }
}
</script>

<template>
  <section class="catalog" id="catalogo">
    <div class="catalog-header">
      <div>
        <p class="eyebrow">La bodega</p>
        <h2>{{ debouncedSearch ? 'Resultados de búsqueda' : activeCategoryId ? categoriesStore.getCategoryName(activeCategoryId) : best.length ? 'Más vendidos' : 'Destacados' }}</h2>
      </div>
      <RouterLink to="/products">Ver catálogo →</RouterLink>
    </div>
    <ProductCatalogGrid
      :products="debouncedSearch || activeCategoryId ? catalogProducts : featured"
      :loading="loadingProducts" :error="productsError" :cart-loading="cartLoading"
      :added-variant-ids="addedVariantIds" @add-to-cart="handleAddToCart"
    />
    <template v-if="!debouncedSearch && !activeCategoryId">
      <div v-if="secondary.length" class="campaigns">
        <BannerCard v-for="banner in secondary" :key="banner.id" :banner="banner" />
      </div>
      <template v-if="recommendations.length && !loadingProducts">
        <div class="catalog-header"><h2>Recomendados</h2></div>
        <ProductCatalogGrid :products="recommendations" :cart-loading="cartLoading"
          :added-variant-ids="addedVariantIds" @add-to-cart="handleAddToCart" />
      </template>
    </template>
    <BannerCard v-for="banner in info" :key="banner.id" :banner="banner" />
    <aside v-if="!info.length && storefrontEnvironment.storeSlug === 'la-cantina'" class="delivery">
      <strong>Envío gratis desde $180.000</strong>
      <span>Entregas en Bucaramanga y Floridablanca</span>
    </aside>
  </section>
</template>

<style scoped>
.campaigns { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 22px; margin: 20px 0; }
.campaigns > :only-child { grid-column: 1/-1; }
.catalog-header a { color: var(--wine); font-weight: 700; text-decoration: none; }
.delivery { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 32px 5%; border-radius: 18px; background: #45101b; color: #fff6e9; }
.delivery strong { font: bold 28px var(--font-display); }
@media(max-width:720px) { .campaigns { grid-template-columns: 1fr; } }

.catalog {
  display: grid;
  gap: 28px;
  margin: 10px 20px 0;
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

@media (max-width: 760px) {
  .catalog { margin-inline: 8px; }
  .catalog-header { flex-wrap: wrap; gap: 10px; }
}
</style>
