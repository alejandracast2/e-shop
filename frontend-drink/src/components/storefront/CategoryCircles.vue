<script setup>
import { storefrontImage } from '../../lib/storefrontApi'
import { useRouter } from 'vue-router'
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'

import { useStorefrontCatalogStore } from '../../stores/storefrontCatalog'
import { useStorefrontCategoriesStore } from '../../stores/storefrontCategories'

const bottleNames = new Set(['ron', 'whisky', 'vodka', 'tequila', 'vinos', 'cervezas'])

function bottleFor(name) {
  const key = name.trim().toLowerCase()
  return bottleNames.has(key) ? key : null
}

const router = useRouter()
const categoriesStore = useStorefrontCategoriesStore()
const catalogStore = useStorefrontCatalogStore()

const { rootCategories } = storeToRefs(categoriesStore)
const { activeCategoryId } = storeToRefs(catalogStore)

const activeRootCategoryId = computed(() =>
  categoriesStore.getRootCategoryId(activeCategoryId.value),
)

onMounted(() => {
  void categoriesStore.loadCategories()
})

function selectCategory(categoryId) {
  router.push({ name: 'products', query: { category: categoryId } })
}

function initialsFor(name) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((token) => token[0])
    .join('')
    .toUpperCase()
}
</script>

<template>
  <section class="categories" aria-labelledby="categories-title">
    <div class="wrap">
      <div class="sec-head">
        <div class="left">
          <div class="eye">Nuestras barras</div>
          <h2 id="categories-title">Categorías <em>de la casa</em></h2>
        </div>
        <RouterLink class="catalog-link" to="/products">
          Ver catálogo
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 12h16m-6-6 6 6-6 6" />
          </svg>
        </RouterLink>
      </div>
      <div class="cat-circles">
        <button type="button" v-for="category in rootCategories" :key="category.id" class="cat-circle"
          :class="{ active: activeRootCategoryId === category.id }" @click="selectCategory(category.id)">
          <span class="cat-disc" aria-hidden="true">
            <img v-if="category.imageUrl" loading="lazy" decoding="async" :src="storefrontImage(category.imageUrl)" alt="" />
            <template v-else>
              <span v-if="bottleFor(category.name)" class="bottle" :class="bottleFor(category.name)"></span>
              <span v-else class="initials">{{ initialsFor(category.name) }}</span>
            </template>
          </span>
          <span class="cname">{{ category.name }}</span>
          <span v-if="category.childrenCount" class="ccount">
            {{ category.childrenCount }} {{ category.childrenCount === 1 ? 'subcategoría' : 'subcategorías' }}
          </span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.wrap {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 28px;
}

.sec-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 36px;
  gap: 24px;
}

.sec-head .left .eye {
  font-size: 11px;
  letter-spacing: .28em;
  text-transform: uppercase;
  color: var(--text-secondary);
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.sec-head .left .eye::before {
  content: "";
  width: 24px;
  height: 1px;
  background: var(--wine)
}

.sec-head .left h2 {
  font-family: var(--font-display);
  font-size: 42px;
  line-height: 1;
  letter-spacing: -.02em;
  margin: 0;
  font-weight: 700;
}

.sec-head .left h2 em {
  color: var(--text-brand);
  font-weight: 500;
}

.categories { padding:clamp(40px,4vw,64px) 0 42px }
.cat-circles {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(max(108px,12.6%),1fr));
  align-items:start;
  gap:26px 1%;
}
.cat-circle {
  display:flex;
  flex-direction:column;
  align-items:center;
  min-width:0;
  padding:10px 0;
  border-radius:16px;
  overflow-wrap:anywhere;
  text-align:center;
}
.cat-disc {
  display:grid;
  place-items:center;
  position:relative;
  background:var(--bone-2);
  border:1px solid var(--line);
  border-radius:50%;
  margin:0 auto 15px;
}
.cat-disc img { width:100%; height:100%; object-fit:contain }
.cname { font:600 16px var(--font-display) }
.ccount { color:var(--text-secondary); margin-top:4px; font-size:12px }
.bottle {
  background-position:center;
  background-repeat:no-repeat;
  background-size:contain;
}
.ron { background-image:url('/categorias/ron.webp') }
.whisky { background-image:url('/categorias/whisky.webp') }
.vodka { background-image:url('/categorias/vodka.webp') }
.vinos { background-image:url('/categorias/vinos.webp') }
.cervezas { background-image:url('/categorias/cervezas.webp') }
/* Isolate the Tavi bottle from its wooden backdrop. */
.tequila {
  background-image:url('/categorias/tequila.webp');
  background-size:125%;
  background-position:50% 40%;
  clip-path:polygon(49% 1.5%,53% 3%,56% 7%,56% 11%,53% 16%,55% 18%,55% 26%,71.5% 30%,72% 92%,71% 93.5%,28% 93.5%,27% 92%,27% 30%,43% 26%,43% 18%,45% 16%,42% 11%,42% 7%,45% 3%);
}
.catalog-link { display:none }
.cat-circle:focus-visible,.catalog-link:focus-visible { outline:2px solid var(--wine); outline-offset:4px }
@media (min-width:901px) {
  .wrap { padding-inline:0 }
  .sec-head { align-items:center; gap:28px; margin-bottom:32px }
  .sec-head::after { content:""; flex:1; height:1px; background:linear-gradient(90deg,var(--line),transparent) }
  .sec-head .left .eye { color:var(--wine-2); font-weight:800; margin-bottom:10px; letter-spacing:.2em }
  .sec-head .left h2 { font-size:clamp(35px,3.5vw,46px); letter-spacing:-.04em; line-height:1.14 }
  .catalog-link {
    order:1;
    display:inline-flex;
    align-items:center;
    gap:12px;
    padding:12px 18px;
    border-radius:30px;
    border:1px solid var(--line);
    font-size:14px;
    font-weight:700;
    color:var(--wine-2);
  }
  .catalog-link:hover { background:var(--wine-2); color:white }
  .cat-disc {
    width:min(88%,146px);
    aspect-ratio:1;
    background:radial-gradient(circle at 50% 35%,#fffdf9,#f4e7d9 85%);
    border-color:#e9d7c5;
    box-shadow:inset 0 0 0 4px #fffaf7,0 7px 14px -11px #4a0d1640;
  }
  .cat-disc img,.bottle {
    position:absolute;
    display:block;
    width:94%;
    height:94%;
    bottom:10%;
    left:3%;
    mix-blend-mode:multiply;
  }
  .initials { color:var(--wine-2); font:italic 600 32px var(--font-display) }
  .cname { font-size:clamp(16px,1.5vw,21px); font-weight:700; line-height:1.35 }
  .cat-circle:is(:hover,:focus-visible,.active) .cat-disc {
    border-color:#c39277;
    box-shadow:inset 0 0 0 4px #fffaf7,0 12px 24px -14px #4a0d1660;
  }
  .cat-circle:is(:hover,:focus-visible,.active) .cname { color:var(--wine-2) }
}
@media(min-width:901px) and (prefers-reduced-motion:no-preference) {
  .cat-disc,.bottle,.cat-disc img,.cname,.catalog-link { transition:all .22s ease }
  .cat-circle:is(:hover,:focus-visible) .cat-disc { transform:translateY(-4px) }
  .cat-circle:is(:hover,:focus-visible) :is(img,.bottle) { transform:scale(1.055) }
}
@media(max-width:900px){
  .cat-circle:hover { background:var(--bone-2) }
  .cat-circle.active .cat-disc { border-color:var(--wine); background:var(--wine-wash); box-shadow:0 0 0 4px var(--bone),0 0 0 5px var(--wine) }
  .cat-disc { overflow:hidden }
  .cat-disc::before { content:""; position:absolute; inset:0; background:repeating-linear-gradient(45deg,rgba(18,16,15,.03) 0 6px, transparent 6px 12px) }
  .categories { padding:24px 0 10px }
  .wrap { padding:0 6px }
  .sec-head { margin:0 0 12px }
  .sec-head .left h2 { font-size:clamp(25px,6.7vw,34px) }
  .sec-head .left .eye { margin-bottom:7px; font-size:10px }
  .cat-circles { display:flex; align-items:start; overflow-x:auto; scroll-snap-type:x proximity; scrollbar-width:thin; gap:5px }
  .cat-circle { flex:0 0 94px; padding:8px 4px; scroll-snap-align:start; overflow-wrap:anywhere }
  .cat-circle .cname { font:700 13px var(--font-sans) }
  .cat-disc { width:74px; height:74px; margin-bottom:9px }
  .cat-disc img { width:100%; object-fit:contain }
  .bottle { width:86%; height:86%; mix-blend-mode:multiply }
  .initials { font:italic 700 24px var(--font-display); color:var(--wine-2) }
  .ccount { display:none }
}
</style>
