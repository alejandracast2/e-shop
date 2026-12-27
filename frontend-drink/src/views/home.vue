<script setup>
import { computed, onMounted, ref } from 'vue'
import StoreBannerCarousel from '../components/storefront/StoreBannerCarousel.vue'
import CategoryCircles from '../components/storefront/CategoryCircles.vue'
import ProductCatalog from '../components/storefront/ProductCatalog.vue'
import ProductPhoto from '../components/storefront/ProductPhoto.vue'
import BannerCard from '../components/storefront/BannerCard.vue'
import { useStorefrontBannersStore } from '../stores/storefrontBanners'
import { useStorefrontCatalogStore } from '../stores/storefrontCatalog'
import { useStorefrontProductsStore } from '../stores/storefrontProducts'
import { useStorefrontCategoriesStore } from '../stores/storefrontCategories'
import { storefrontRequest, storefrontImage, storefrontEnvironment } from '../lib/storefrontApi'
import { recentIds } from '../lib/recentProducts'

const catalog = useStorefrontCatalogStore()
const products = useStorefrontProductsStore()
const categories = useStorefrontCategoriesStore()
const banners = useStorefrontBannersStore()
const local = storefrontEnvironment.storeSlug === 'la-cantina'
const whatsapp = 'https://wa.me/573187797061'
const defaults = ['hero','benefits','categories','best','featured','secondary','offers','pick','occasions','brands','recent','info','faq','contact']
const home = ref({ order: defaults, hidden: [], featured: [], brands: [] })
const order = computed(() => home.value.order.filter(key => !home.value.hidden.includes(key)))
const bestIds = ref([])
const recent = recentIds()
const pending = ref(true)
const configured = ref(false)
const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const secondary = computed(() => banners.banners.filter(b => b.placement === 'secondary'))
const info = computed(() => banners.banners.filter(b => b.placement === 'info'))
const results = computed(() => products.catalogProducts.filter(p =>
  p.title.toLowerCase().includes(catalog.debouncedSearch.toLowerCase())))
const available = computed(() => products.catalogProducts.filter(p => p.available))
const byIds = ids => ids.map(id => available.value.find(p => p.id === id)).filter(Boolean)
const best = computed(() => byIds(bestIds.value))
const featured = computed(() => {
  const selected = byIds(home.value.featured)
  if (selected.length) return selected
  return available.value.filter(p => !best.value.includes(p)).sort((a,b) =>
    Number(b.isNew) - Number(a.isNew) || Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl))
  ).slice(0,8)
})
const pick = computed(() => byIds([home.value.pick])[0] || available.value.find(p => p.imageUrl)
  || available.value.find(p => /^whisky/i.test(p.title)) || featured.value[0] || best.value[0])
const rows = computed(() => ({
  best: { title: 'Los más vendidos', items: best.value.map(p => ({...p, tags: [...new Set(['Más vendido', ...p.tags])] })) },
  featured: { title: 'Destacados de la casa', items: featured.value },
  offers: { title: 'Ofertas especiales', items: available.value.filter(p => p.discountPercent > 0)
    .sort((a,b) => b.discountPercent - a.discountPercent).map(p => ({...p, tags: p.tags.map(t => t === p.discountTag ? 'Oferta · '+t : t), discountTag: 'Oferta · '+p.discountTag })) },
  recent: { title: 'Vistos recientemente', items: byIds(recent) },
}))
const brands = computed(() => {
  const names = new Set(available.value.map(p => p.brand).filter(Boolean))
  const chosen = home.value.brands.filter(b => names.has(b.name))
  return chosen.length ? chosen : [...names].slice(0,12).map(name => ({ name }))
})
const occasions = computed(() => [
  ['Para celebrar','Vinos'], ['Para regalar','Whisky'], ['Para compartir','Cervezas'],
].map(([title,name]) => ({ title, category: categories.rootCategories.find(c => c.name === name) }))
  .filter(item => item.category))
const faqs = [
  ['¿A dónde hacen domicilios?', 'Entregamos en Bucaramanga y Floridablanca, Santander. El envío cuesta $11.000 y es gratis en compras desde $180.000.'],
  ['¿Cómo pago con Nequi?', 'Elige Nequi al finalizar la compra y transfiere al 315 721 0552. Envía el comprobante y el número de pedido al WhatsApp 318 779 7061 para que validemos el pago antes del envío.'],
  ['¿Dónde consulto mi pedido?', 'Inicia sesión con la cuenta que usaste para comprar y entra en Mi cuenta → Mis pedidos para consultar su estado.'],
]
catalog.selectCategory('')
catalog.setSearchQuery('')
catalog.debouncedSearch = ''

onMounted(async () => {
  void banners.loadBanners({ force: true })
  void categories.loadCategories()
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
    <h1 class="sr">La Cantina · Vinos y licores</h1>
    <p v-if="products.productsError" role="alert">No pudimos cargar los productos. <button @click="products.loadProducts()">Reintentar</button></p>
    <section v-if="catalog.debouncedSearch" aria-live="polite">
      <ProductCatalog v-if="results.length || pending" class="block" title="Resultados de búsqueda" :products="results" :loading="pending"/>
      <p v-else>No hay productos para «{{ catalog.debouncedSearch }}».</p>
    </section>
    <div v-if="!configured && !catalog.debouncedSearch" class="hero-loading" role="status" aria-label="Cargando portada"></div>
    <template v-for="key in (catalog.debouncedSearch || !configured ? [] : order)" :key="key">
      <StoreBannerCarousel v-if="key === 'hero'" />
      <section v-else-if="key === 'benefits' && local" class="benefits" aria-label="Servicios">
        <div><svg viewBox="0 0 24 24"><path d="M2 17V5h13v12H8m7-9h4l3 5v4h-2m-5 0h1M2 17h2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></svg>
          <span><b>Domicilios</b>Bucaramanga y Floridablanca</span></div>
        <div><svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="3"/><path d="m9 11 2 2 4-4m-4 10h2"/></svg>
          <span><b>Pago con Nequi</b>Desde tu celular</span></div>
        <a :href="whatsapp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M21 11a9 9 0 0 1-13 8l-6 2 2-6a9 9 0 1 1 17-4ZM8 11h8"/></svg>
          <span><b>¿Necesitas ayuda?</b>Escríbenos por WhatsApp</span></a>
      </section>
      <CategoryCircles v-else-if="key === 'categories'" id="categorias" />
      <template v-else-if="rows[key]">
        <ProductCatalog v-if="pending ? key === 'featured' : rows[key].items.length" class="block"
          :id="key === 'featured' ? 'catalogo' : key" :title="rows[key].title" :products="rows[key].items" :loading="pending"/>
      </template>
      <section v-else-if="key === 'secondary'" class="campaigns block" aria-label="Selecciones de la tienda">
        <BannerCard v-for="banner in secondary" :key="banner.id" :banner="banner" />
        <template v-if="!secondary.length && local">
          <RouterLink v-for="item in occasions.slice(0,2)" :key="item.title" :to="{name:'products',query:{category:item.category.id}}" class="promo">
            <span>Explora la colección</span><strong>{{ item.category.name }}</strong><b>Ver selección →</b>
            <img :src="'/categorias/'+item.category.name.toLowerCase()+'.webp'" alt="" loading="lazy">
          </RouterLink>
        </template>
      </section>
      <section v-else-if="key === 'pick' && pick && !pending" class="pick block">
        <div><p class="kicker">Recomendación de la casa</p><h2>{{ pick.title }}</h2>
          <p v-if="pick.description">{{ pick.description }}</p>
          <strong>{{ money.format(pick.price) }}</strong>
          <RouterLink :to="{name:'products',query:{product:pick.id}}">Ver producto →</RouterLink>
        </div>
        <ProductPhoto :product="pick" />
      </section>
      <section v-else-if="key === 'occasions' && occasions.length" class="block">
        <h2>Compra por <em>ocasión</em></h2>
        <div class="occasions">
          <RouterLink v-for="item in occasions" :key="item.title" :to="{name:'products',query:{category:item.category.id}}">
            <strong>{{ item.title }}</strong><span>{{ item.category.name }} →</span>
          </RouterLink>
        </div>
      </section>
      <section v-else-if="key === 'brands' && brands.length && !pending" class="block">
        <h2>Marcas <em>destacadas</em></h2>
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
      <section v-else-if="key === 'faq' && local" class="faq block">
        <h2>Preguntas <em>frecuentes</em></h2>
        <div><details v-for="[question,answer] in faqs" :key="question">
          <summary>{{ question }}</summary><p>{{ answer }}</p>
        </details></div>
      </section>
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
.block{max-width:1280px;margin:clamp(34px,5vw,70px) auto 0}
#categorias + .block{margin-top:16px}
.block:empty{display:none}
h2{margin:0 0 22px;font:700 clamp(27px,3vw,40px)/1.15 var(--font-display);letter-spacing:-.04em}
em{color:var(--wine-2)}
.benefits,.occasions{display:grid;grid-template-columns:repeat(3,1fr)}
.benefits{max-width:1280px;margin:20px auto 0;border-block:1px solid var(--line);padding:18px 0}
.benefits>*{display:flex;justify-content:center;gap:16px;align-items:center;color:var(--ink-3);font-size:13px}
.benefits>*+*{border-left:1px solid var(--line)}
.benefits b{display:block;font-size:15px;color:var(--ink)}
svg{width:30px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.benefits svg{color:var(--wine-2)}
.campaigns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.campaigns>:only-child{grid-column:1/-1}
.promo,.pick{border-radius:22px;overflow:hidden;position:relative}
.promo{display:grid;align-content:center;min-height:230px;padding:7%;background:linear-gradient(115deg,#42121f,#8a3841);color:#fff7ea}
.promo:nth-child(2){background:linear-gradient(115deg,#37221b,#92572a)}
.promo:before{content:'';position:absolute;inset:8% 5% auto auto;width:32%;aspect-ratio:1;border-radius:50% 50% 0 0;background:#ffdfb533;border:1px solid #ffebcd66;height:110%}
.promo img{position:absolute;right:5%;top:10%;height:82%;width:32%;object-fit:contain;filter:drop-shadow(5px 7px 6px #1f060988)}
.promo span,.kicker{text-transform:uppercase;letter-spacing:.17em;font-size:11px;font-weight:800}
.promo strong{font:italic 600 clamp(36px,4vw,56px) var(--font-display);margin:6px 0 20px}
.promo b{font-size:14px}
.pick{display:grid;grid-template-columns:1.2fr 1fr;background:#400e1c;color:var(--bone)}
.pick>div:first-child{padding:10%}
.pick h2{color:inherit;max-width:18ch}
.pick .kicker{color:#f1c599;margin:0 0 20px}
.pick strong{display:block;margin:22px 0;font-size:24px}
.pick a{display:inline-block;padding:13px 24px;background:var(--bone);color:var(--wine-3);font-weight:800;border-radius:30px}
.pick .photo{border-radius:0;min-height:310px}
.occasions{gap:14px}
.occasions a{padding:26px;border-radius:16px;background:#f4e8df;display:grid;gap:12px}
.occasions a:nth-child(2){background:#f4e2e4}
.occasions a:last-child{background:#efe9d9}
.occasions strong,.brands a{font:700 24px var(--font-display)}
.occasions span{color:var(--wine-2);font-size:14px;font-weight:700}
.brands{display:flex;overflow:auto;scroll-snap-type:x proximity;scrollbar-width:thin;gap:12px;padding-bottom:10px}
.brands a{display:grid;place-items:center;flex:0 0 185px;min-height:94px;background:white;color:var(--ink-3);font-size:21px;scroll-snap-align:start;border:1px solid var(--line-2);border-radius:12px;padding:12px;text-align:center;overflow-wrap:anywhere}
.brands img{max-height:68px;max-width:145px}
.faq{display:grid;grid-template-columns:2fr 3fr;gap:20px;border-top:1px solid var(--line);padding-top:34px}
details{border-bottom:1px solid var(--line)}
summary{list-style:none;cursor:pointer;font-weight:800;padding:18px 0}
summary::-webkit-details-marker{display:none}
summary:after{content:'+';float:right;color:var(--wine);font-size:20px}
details[open] summary:after{content:'−'}
details p{margin:0 0 20px;color:var(--text-secondary);line-height:1.7}
.contact{position:fixed;right:22px;bottom:22px;z-index:30;display:grid;place-items:center;background:#14674a;color:white;border:2px solid white;width:54px;height:54px;border-radius:50%;box-shadow:0 6px 18px #2915162b}
@media(prefers-reduced-motion:no-preference){
  .promo img,.occasions a,.brands a,.contact{transition:transform .25s}
  .promo:hover img,.occasions a:hover,.contact:hover{transform:translateY(-4px)}
  .brands a:hover{color:var(--wine)}
  @supports(animation-timeline:view()){.block{animation:appear linear both;animation-timeline:view();animation-range:entry 0% entry 16%}}
}
@keyframes appear{from{opacity:.6;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(max-width:900px){
  .benefits>*{flex-direction:column;text-align:center;gap:6px;padding:0 4px;font-size:11px}
  .benefits b{font-size:13px}
  .contact{bottom:calc(76px + env(safe-area-inset-bottom));width:46px;height:46px;right:12px}
}
@media(max-width:720px){
  .page-content{padding:0 8px 40px}
  .block,.benefits{margin-inline:5px}
  .campaigns,.faq,.pick,.occasions{grid-template-columns:1fr;gap:10px}
  .promo{min-height:180px}
  .benefits{padding:12px 0;margin-top:8px}
  .benefits svg{width:23px}
  .benefits span{overflow-wrap:anywhere}
  .pick .photo{grid-row:1;min-height:230px}
  .pick>div:first-child{padding:22px}
  .occasions a{grid-template-columns:1fr auto;align-items:center;padding:17px}
  .occasions strong{font-size:19px}
  .brands a{flex-basis:150px;font-size:18px}
  .faq h2{margin-bottom:0}
}
</style>
