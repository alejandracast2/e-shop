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

          <h2 id="categories-title">¿Qué vas a tomar?</h2>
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
.categories { max-width:1280px; margin:32px auto 0; padding-bottom:24px; border-bottom:1px solid var(--line) }
.sec-head,.catalog-link { display:flex; align-items:center; justify-content:space-between; gap:8px }
h2 { margin:0; font:800 clamp(22px,2.6vw,34px)/1.15 var(--font-display); color:var(--ink); letter-spacing:-.04em }
.catalog-link { font-weight:700; font-size:14px; color:var(--wine); white-space:nowrap }
.cat-circles { display:flex; gap:12px; overflow-x:auto; scroll-snap-type:x proximity; padding:18px 0 6px; scrollbar-width:thin }
.cat-circle { flex:1 0 125px; scroll-snap-align:start; padding:0; color:var(--ink); font-weight:700; display:flex; flex-direction:column; align-items:center; gap:8px }
.cat-disc { display:grid; place-items:center; width:100%; height:120px; position:relative; isolation:isolate }
.cat-disc::after { content:''; position:absolute; inset:28% 0 0; background:#f2f5fa; border-radius:8px; z-index:-1 }
.cat-circle:first-child .cat-disc::after { background:#fff1bc }
.cat-circle:nth-child(2) .cat-disc::after { background:#dbeaff }
.cat-circle:hover .cname,.catalog-link:hover { text-decoration:underline }
.cat-circle:focus-visible { outline-offset:-2px }
.cat-disc img,.bottle { display:block; width:95%; height:100%; position:absolute; object-fit:contain; background:center / contain no-repeat; mix-blend-mode:multiply }
.initials { font:800 28px var(--font-display) }
.ccount { font-size:12px; font-weight:500; color:var(--text-secondary) }
@media(max-width:900px) {
  .categories { margin:24px 5px 0; padding-bottom:12px }
  .cat-circle { flex-basis:95px; font-size:13px }
  .cat-circles { gap:8px; padding-top:12px }
  .cat-disc { height:88px }
  .catalog-link { font-size:12px }
  .catalog-link svg,.ccount { display:none }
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
</style>
