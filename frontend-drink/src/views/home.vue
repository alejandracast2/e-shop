<script setup>
import { recentIds } from '../lib/recentProducts'
import { useStorefrontCategoriesStore } from '../stores/storefrontCategories'
import { whatsapp } from '../lib/contact'
import { computed, onMounted, ref } from 'vue'
import StoreBannerCarousel from '../components/storefront/StoreBannerCarousel.vue'
import CategoryCircles from '../components/storefront/CategoryCircles.vue'
import ProductCatalog from '../components/storefront/ProductCatalog.vue'
import BannerCard from '../components/storefront/BannerCard.vue'
import { useStorefrontBannersStore } from '../stores/storefrontBanners'
import { useStorefrontCatalogStore } from '../stores/storefrontCatalog'
import { useStorefrontProductsStore } from '../stores/storefrontProducts'
import { storefrontRequest, storefrontImage, storefrontEnvironment } from '../lib/storefrontApi'
const catalog = useStorefrontCatalogStore()
const products = useStorefrontProductsStore()
const banners = useStorefrontBannersStore()
const local = storefrontEnvironment.storeSlug === 'la-cantina'
const defaults = ['hero','benefits','categories','best','featured','secondary','offers','pick','occasions','brands','recent','info','faq','contact']
const home = ref({ order: defaults, hidden: [], featured: [], brands: [] })
const order = computed(() => home.value.order.filter(key => !home.value.hidden.includes(key)))
const recent = recentIds()
const categories = useStorefrontCategoriesStore()
const plans = [
  { title: 'Para ver el partido', category: 'Cervezas', icon: 'M3 4h18v13H3zM8 21h8m-4-4v4M12 4v13M3 8h3v5H3m18-5h-3v5h3M15 10.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0' },
  { title: 'Para celebrar', category: 'Aguardiente', icon: 'M3 21h18M4 21v-9a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9M4 14q2 4 4 0 2 4 4 0 2 4 4 0 2 4 4 0M8 10V7m4 3V7m4 3V7M8 4V3m4 1V2m4 2V3' },
  { title: 'Para regalar', category: 'Whisky', icon: 'M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C3 8 5 2 8 3q3 0 4 5c9 0 7-6 4-5q-3 0-4 5' },
]
const occasions = computed(() => plans.map(plan => ({
  ...plan,
  id: categories.rootCategories.find(c => c.name.trim().toLowerCase() === plan.category.toLowerCase())?.id,
})).filter(plan => plan.id))
const bestIds = ref([])
const pending = ref(true)
const configured = ref(false)
const secondary = computed(() => banners.banners.filter(b => b.placement === 'secondary'))
const info = computed(() => banners.banners.filter(b => b.placement === 'info'))
const results = computed(() => products.catalogProducts.filter(p =>
  p.title.toLowerCase().includes(catalog.debouncedSearch.toLowerCase())))
const available = computed(() => products.catalogProducts.filter(p => p.available))
const byIds = ids => ids.map(id => available.value.find(p => p.id === id)).filter(Boolean)
const best = computed(() => byIds(bestIds.value))
const featured = computed(() => {
  const chosen = byIds(home.value.featured)
  if (chosen.length) return chosen
  const priority = p => /^(cerveza|aguardiente)/i.test(p.title)
  const other = available.value.filter(p => !best.value.includes(p))
  return (other.length ? other : [...available.value])
    .sort((a,b) => Number(priority(b)) - Number(priority(a)) || Number(b.isNew) - Number(a.isNew))
    .slice(0,8)
})
const rows = computed(() => ({
  best: { title: 'Lo más pedido', items: best.value.map(p => ({...p, tags: [...new Set(['Más vendido', ...p.tags])] })) },
  featured: { title: 'Productos destacados', items: featured.value },
  recent: { title: 'Vistos recientemente', items: byIds(recent) },
  offers: { title: 'Promociones', items: available.value.filter(p => p.discountPercent > 0)
    .sort((a,b) => b.discountPercent - a.discountPercent).map(p => ({...p, tags: p.tags.map(t => t === p.discountTag ? 'Oferta · '+t : t), discountTag: 'Oferta · '+p.discountTag })) },
}))
const brands = computed(() => {
  const names = new Set(available.value.map(p => p.brand).filter(Boolean))
  const chosen = home.value.brands.filter(b => names.has(b.name))
  return chosen.length ? chosen : [...names].map(name => ({ name }))
})
catalog.selectCategory('')
catalog.setSearchQuery('')
catalog.debouncedSearch = ''

onMounted(async () => {
  void banners.loadBanners({ force: true })
  await Promise.all([
    products.loadProducts(),
    storefrontRequest('/storefront/home').then(data => { home.value = data })
      .catch(() => { /* La portada predeterminada funciona con versiones anteriores de la API. */ })
      .finally(() => { configured.value = true }),
    storefrontRequest('/storefront/best-sellers').then(ids => { bestIds.value = ids }).catch(() => {}),
  ])
  pending.value = false
})
</script>

<template>
  <main class="page-content">
    <h1 class="sr">La Cantina · Cerveza y aguardiente</h1>
    <p v-if="products.productsError" role="alert">No pudimos cargar los productos. <button @click="products.loadProducts()">Reintentar</button></p>
    <section v-if="catalog.debouncedSearch" aria-live="polite">
      <ProductCatalog v-if="results.length || pending" class="block" title="Resultados de búsqueda" :products="results" :loading="pending"/>
      <p v-else>No hay productos para «{{ catalog.debouncedSearch }}».</p>
    </section>
    <div v-if="!configured && !catalog.debouncedSearch" class="hero-loading" role="status" aria-label="Cargando portada"></div>
    <template v-for="key in (catalog.debouncedSearch || !configured ? [] : order)" :key="key">
      <StoreBannerCarousel v-if="key === 'hero'" />
      <section v-else-if="key === 'benefits' && local" class="benefits" aria-label="Beneficios">
        <div>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 17V5h13v12H8m7-9h4l3 5v4h-2m-5 0h1M2 17h2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></svg>
          <span><strong>Domicilios</strong>Bucaramanga y Floridablanca</span>
        </div>
        <RouterLink to="/ayuda">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="m9 11 2 2 4-4m-4 9h2"/></svg>
          <span><strong>Pago con Nequi</strong>Cómo pagar</span>
        </RouterLink>
        <a :href="whatsapp" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11a9 9 0 0 1-13 8l-6 2 2-6a9 9 0 1 1 17-4Z"/><path d="M8 10h8m-8 4h5"/></svg>
          <span><strong>¿Necesitas ayuda?</strong>Escríbenos por WhatsApp</span>
        </a>
      </section>
      <CategoryCircles v-else-if="key === 'categories'" id="categorias" />
      <template v-else-if="rows[key]">
        <ProductCatalog v-if="pending ? key === 'best' : rows[key].items.length" class="block"
          :id="key === 'featured' ? 'catalogo' : key" :title="rows[key].title" :products="rows[key].items" :loading="pending"/>
      </template>
      <section v-else-if="key === 'secondary' && secondary.length" class="campaigns block" aria-label="Selecciones de la tienda">
        <BannerCard v-for="banner in secondary" :key="banner.id" :banner="banner" />
      </section>
      <section v-else-if="key === 'occasions' && occasions.length" class="block" aria-labelledby="plans-title">
        <h2 id="plans-title">Compra por ocasión</h2>
        <div class="plans">
          <RouterLink v-for="plan in occasions" :key="plan.id" :to="{name:'products',query:{category:plan.id}}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="plan.icon"/></svg>
            <span><strong>{{ plan.title }}</strong>{{ plan.category }}</span>
            <svg class="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>
          </RouterLink>
        </div>
      </section>
      <section v-else-if="key === 'brands' && brands.length && !pending" class="block">
        <h2>Marcas disponibles</h2>
        <div class="brands">
          <RouterLink v-for="b in brands" :key="b.name" :to="{name:'products',query:{brand:b.name}}">
            <img v-if="b.logo" :src="storefrontImage(b.logo)" :alt="b.name" loading="lazy">
            <span v-else>{{ b.name }}</span>
          </RouterLink>
        </div>
      </section>
      <template v-else-if="key === 'info'">
        <BannerCard v-for="banner in info" :key="banner.id" :banner="banner" class="block" />
      </template>
      <a v-else-if="key === 'contact' && local" class="contact" :href="whatsapp" target="_blank" rel="noopener" aria-label="Abrir WhatsApp de La Cantina">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.6a9 9 0 0 1-13.2 8L2 21.5l1.8-5.7A9 9 0 1 1 21 11.6Z"/><path fill="currentColor" stroke="none" d="M8 6.5q-2 1-1 3.7t4.6 5 5.5.6l.6-1.7-3.5-1.7-1.2 1.4q-2.6-1.2-3.4-3.3l1-1.2-1.3-3Z"/></svg>
      </a>
    </template>
  </main>
</template>

<style scoped>
.page-content{margin:auto;padding:0 20px 60px;max-width:1360px}
.hero-loading{aspect-ratio:3;background:var(--bone-4);margin:24px auto;border-radius:16px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.block{max-width:1280px;margin:clamp(30px,3.5vw,48px) auto 0}
#categorias + .block{margin-top:16px}
.block:empty{display:none}
h2{margin:0 0 22px;color:var(--ink);font:800 clamp(23px,2.6vw,34px)/1.15 var(--font-display);letter-spacing:-.04em}
.benefits { max-width:1280px; margin:16px auto 0; display:grid; grid-template-columns:repeat(3,1fr); border-bottom:1px solid var(--line); padding:8px 0 20px }
.benefits > * { display:flex; align-items:center; justify-content:center; gap:14px; color:var(--text-secondary); font-size:14px }
.benefits > * + * { border-left:1px solid var(--line) }
.benefits svg { color:var(--wine) }
.benefits strong { display:block; color:var(--ink); font-size:16px }
.benefits a:hover span { color:var(--wine); text-decoration:underline }
.plans { display:grid; grid-template-columns:repeat(auto-fit,minmax(255px,1fr)); background:var(--ink); border-radius:10px; overflow:hidden }
.plans a { display:flex; align-items:center; gap:16px; padding:28px clamp(16px,2.5vw,36px); font-size:14px; color:#dae7ff }
.plans a + a { border-left:1px solid #ffffff42 }
.plans a:hover,.plans a:focus-visible { background:var(--wine); outline-offset:-4px; outline-color:var(--text-accent) }
.plans strong { display:block; color:white; font:700 clamp(16px,1.45vw,20px) var(--font-display); margin-bottom:4px }
.plans svg { color:var(--text-accent) }
.plans .arrow { margin-left:auto; width:22px }
@media(max-width:900px){
  .plans { grid-template-columns:1fr }
  .plans a { padding:16px 20px }
  .plans a + a { border-left:0; border-top:1px solid #ffffff42 }
  .benefits > * { flex-direction:column; justify-content:flex-start; gap:6px; padding:0 4px; text-align:center; font-size:12px; overflow-wrap:anywhere }
  .benefits strong { font-size:13px }
  .benefits svg { width:24px }
  .benefits { padding:6px 0 14px; margin:12px 4px 0 }
}
svg{width:30px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.campaigns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.campaigns>:only-child{grid-column:1/-1}
.brands{display:flex;overflow:auto;scroll-snap-type:x proximity;scrollbar-width:thin;gap:12px;padding-bottom:10px}
.brands a{display:grid;place-items:center;flex:0 0 auto;min-height:52px;background:white;color:var(--ink-3);font-size:17px;font-weight:700;scroll-snap-align:start;border-right:1px solid var(--line);padding:12px 24px;text-align:center;overflow-wrap:anywhere}
.brands img{max-height:68px;max-width:145px}
.contact{position:fixed;right:14px;bottom:14px;z-index:30;display:grid;place-items:center;background:#14674a;color:white;border:2px solid white;width:54px;height:54px;border-radius:50%;box-shadow:0 6px 18px #2915162b}
@media(max-width:900px){
  .contact{bottom:calc(76px + env(safe-area-inset-bottom));width:46px;height:46px;right:12px}
}
@media(max-width:720px){
  .page-content{padding:0 8px 40px}
  .block{margin-inline:5px}
  .campaigns{grid-template-columns:1fr;gap:10px}
  .brands a{flex-basis:150px;font-size:18px}

}
</style>
