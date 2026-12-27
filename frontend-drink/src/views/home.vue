<script setup>
import StoreBannerCarousel from '../components/storefront/StoreBannerCarousel.vue'
import CategoryCircles from '../components/storefront/CategoryCircles.vue'
import ProductCatalog from '../components/storefront/ProductCatalog.vue'
import { onMounted } from 'vue'
import { useStorefrontBannersStore } from '../stores/storefrontBanners'
import { useStorefrontCatalogStore } from '../stores/storefrontCatalog'

const catalog = useStorefrontCatalogStore()
catalog.selectCategory('')
catalog.setSearchQuery('')
catalog.debouncedSearch = ''
const banners = useStorefrontBannersStore()
onMounted(() => banners.loadBanners({ force: true }))
</script>

<template>
  <main class="page-content">
    <StoreBannerCarousel />
    <CategoryCircles id="categorias" />
    <ProductCatalog />
  </main>
</template>

<style scoped>
.page-content { margin: 0 auto; padding: 0 20px 50px; max-width: 1360px; }
@media (max-width: 720px) {
  .page-content { padding-inline: 8px; }
}
</style>
