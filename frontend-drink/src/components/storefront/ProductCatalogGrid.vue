<script setup>
import { useStorefrontCartStore } from '../../stores/storefrontCart'
import { useStorefrontUiStore } from '../../stores/storefrontUi'
import ProductPhoto from './ProductPhoto.vue'
import { computed, ref } from 'vue'

import { useStorefrontFavoritesStore } from '../../stores/storefrontFavorites'

const props = defineProps({
  products: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: '',
  },
  cartLoading: {
    type: Boolean,
    default: false,
  },
  showFavoriteButton: {
    type: Boolean,
    default: true,
  },
  loadingMessage: {
    type: String,
    default: 'Cargando productos...',
  },
  emptyMessage: {
    type: String,
    default: 'No hay productos activos para los filtros actuales.',
  },
  locale: {
    type: String,
    default: 'es-CO',
  },
  currency: {
    type: String,
    default: 'COP',
  },
  currencyFormatter: {
    type: Function,
    default: null,
  },
  maxQuantity: {
    type: Number,
    default: 99,
  },
})

const emit = defineEmits(['add-to-cart'])

const favoritesStore = useStorefrontFavoritesStore()

const cart = useStorefrontCartStore()
const ui = useStorefrontUiStore()
const selection = ref({})
const lines = computed(() => new Map(cart.cartItems.map(item => [item.variantId, item])))
const cards = computed(() => props.products.map(product => {
  const choice = product.options?.find(v => v.variantId === selection.value[product.id])
  const current = choice ? { ...product, ...choice } : product
  return { ...current, line: lines.value.get(current.variantId) }
}))

async function adjust(product, delta) {
  if (cart.loading || !product.line) return
  const quantity = product.line.quantity + delta
  if (delta > 0 && quantity > Math.min(product.stock, props.maxQuantity)) return
  if (quantity === 0) await cart.removeCartItem(product.line)
  else await cart.changeCartQuantity(product.line, quantity)
  if (cart.error) ui.showToast(cart.error)
}

function getProductTags(product) {
  return Array.isArray(product?.tags) ? product.tags : []
}

function formatCurrency(value) {
  if (props.currencyFormatter) {
    return props.currencyFormatter(value)
  }

  return new Intl.NumberFormat(props.locale, {
    style: 'currency',
    currency: props.currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function isDiscountTag(product, tag) {
  return tag === product?.discountTag
}

function isNewTag(tag) {
  return String(tag || '').toLowerCase() === 'nuevo'
}

function isFavorite(product) {
  return favoritesStore.isFavorite(product)
}

function handleAddToCart(product) {
  emit('add-to-cart', {
    product,
    quantity: 1,
  })
}

function handleToggleFavorite(product) {
  favoritesStore.toggleFavorite(product)
}
</script>

<template>
  <div v-if="loading" class="catalog-status">{{ loadingMessage }}</div>
  <div v-else-if="error" class="catalog-status catalog-status--error">{{ error }}</div>
  <div v-else-if="!products.length" class="catalog-status">
    {{ emptyMessage }}
  </div>

  <div v-else class="catalog-grid">
    <article v-for="product in cards" :key="product.id" class="product-card">
      <div class="tags">
        <div v-if="getProductTags(product).length" class="tag-list">
          <span v-for="tag in getProductTags(product)" :key="tag" class="ptag" :class="{
            sale: isDiscountTag(product, tag),
            new: isNewTag(tag),
          }">
            {{ tag }}
          </span>
        </div>
      </div>

      <button v-if="showFavoriteButton" class="fav" :class="{ on: isFavorite(product) }" type="button"
        :aria-pressed="isFavorite(product)" :aria-label="isFavorite(product)
          ? `Quitar ${product.title} de favoritos`
          : `Marcar ${product.title} como favorito`" @click="handleToggleFavorite(product)">
        <svg viewBox="0 0 24 24" :fill="isFavorite(product) ? 'currentColor' : 'none'" stroke="currentColor"
          stroke-width="2">
          <path
            d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      <RouterLink class="product-visual" :to="{ name: 'products', query: { product: product.id } }" :aria-label="'Ver ' + product.title">
        <ProductPhoto :product="product" />
      </RouterLink>

      <h3 class="pname"><RouterLink :to="{name:'products',query:{product:product.id}}">{{ product.title }}</RouterLink></h3>
      <div class="pactions">
        <select v-if="product.options?.length > 1" :aria-label="'Presentación de ' + product.title"
          :value="product.variantId" @change="selection[product.id] = $event.target.value">
          <option v-for="option in product.options" :key="option.variantId" :value="option.variantId">
            {{ option.presentation }}{{ option.available ? '' : ' · Agotado' }}
          </option>
        </select>
        <span v-else class="size">{{ product.presentation || 'Sin presentación' }}</span>
        <div class="pprice" v-if="product.variantId">
          <span class="now">{{ formatCurrency(product.price) }}</span>
          <del v-if="product.discountPercent" class="was">{{ formatCurrency(product.basePrice) }}</del>
        </div>
        <span class="stock" :class="{ unavailable: !product.available }">{{ product.stockLabel }}</span>
        <div v-if="product.line" class="qty">
          <button type="button" :disabled="cartLoading" :aria-label="(product.line.quantity === 1 ? 'Quitar ' : 'Restar ') + product.title" @click="adjust(product,-1)">−</button>
          <output aria-live="polite">{{ product.line.quantity }}</output>
          <button type="button" :disabled="cartLoading || product.line.quantity >= Math.min(product.stock, maxQuantity)"
            :aria-label="'Sumar ' + product.title" @click="adjust(product,1)">+</button>
        </div>
        <button v-else class="addbtn" type="button" :disabled="!product.available || cartLoading"
          @click="handleAddToCart(product)">{{ product.available ? '+ Agregar' : 'Agotado' }}</button>
      </div>
    </article>
  </div>
</template>

<style scoped>
.catalog-status {
  padding: 32px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.76);
  border: 1px solid rgba(18, 16, 15, 0.08);
  color: var(--text-secondary);
}

.catalog-status--error {
  color: var(--text-brand-dark);
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
}

@media (min-width:761px) and (max-width:1100px) {
  .catalog-grid { grid-template-columns:repeat(3,minmax(0,1fr)) }
}

.product-card {
  background: #fff;
  padding: 8px;
  min-width:0;
  display: flex;
  flex-direction: column;
  position: relative;

}

.fav {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--text-secondary);
  z-index: 2;
  transition: 0.15s all;
}

.fav:hover,
.fav.on {
  color: var(--text-brand);
}

.fav svg {
  width: 18px;
  height: 18px;
  stroke-width: 1.5;
}

.tags {
  position: absolute;
  top: 14px;
  left: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  z-index: 2;
}

.tag-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ptag {
  font-size: 11px;
  letter-spacing: 0.04em;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 0 4px 4px 0;
}

.ptag.sale {
  background: var(--wine);
  color: var(--text-on-dark);
}

.ptag.new {
  background: var(--ink);
  color: var(--text-on-dark);
}

.ptag.added {
  background: var(--bone);
  color: var(--text-brand);
  border: 1px solid var(--wine);
}

.product-visual { display:block; height:246px; margin-bottom:14px }
.tags { z-index:1; pointer-events:none }
.ptag:not(.sale,.new,.added) { background:var(--wine-3); color:var(--bone) }

.pprice {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 6px;
}

.pprice .now {
  font-family: var(--font-sans);
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--text-primary);
}

.pprice .was {
  font-size: 13px;
  color: var(--text-secondary);
  text-decoration: line-through;
  font-weight: 400;
}

.pname {
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.3;
  font-weight: 400;
  margin: 0 0 8px;
  letter-spacing: 0;
  color: var(--text-primary);
  min-height: 38px;
}

.pactions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: auto;
}

.qty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 3px;
}

.qty button {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--text-secondary);
  font-size: 14px;
  background: var(--bone-4);
}

.qty button:last-of-type { background:var(--wine-wash) }

.qty button:hover {
  filter: brightness(1.1);
}

.qty button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  filter: none;
}

.addbtn {
  width: 100%;
  padding: 10px 16px;
  min-height:44px;
  border-radius: 8px;
  background: var(--text-accent);
  color: var(--ink);
  font-size: 13px;
  letter-spacing: 0.01em;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: 0.15s background;
}

.addbtn:hover {
  background: var(--accent-hover);
}

.addbtn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.addbtn svg {
  width: 15px;
  height: 15px;
}

.product-card { min-width:0 }
@media(max-width:760px){
  .catalog-grid { gap:12px 10px; grid-template-columns:repeat(2,minmax(0,1fr)) }

  .tags { top:10px; max-width:calc(100% - 42px); pointer-events:none }
  .ptag { font-size:10px; padding:4px 6px; overflow-wrap:anywhere; align-self:flex-start }
  .fav { top:1px; right:1px; width:42px; height:42px; background:#ffffffde }
  .product-visual { min-height:0; height:clamp(148px,44vw,240px); border-radius:10px }
  .product-visual { margin:0 0 8px }

  .pprice { flex-wrap:wrap; gap:2px 6px; margin-bottom:4px; line-height:1.25 }
  .pprice .now { font-size:clamp(16px,4.6vw,20px); font-weight:800 }
  .pprice .was { font-size:11px }
  .pname { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; min-height:2.6em; font-size:14px; font-weight:600; margin-bottom:10px }
  .qty { padding:2px }
  .qty button { width:36px; height:36px; font-size:19px; flex:none }

  .addbtn { padding:9px 4px; min-height:44px; gap:5px; font-weight:700 }
  .addbtn:active,.fav:active { transform:scale(.96) }
}

.product-visual { height:clamp(175px,17vw,225px); margin-bottom:10px }
.pname { font-weight:700; font-size:16px; color:var(--ink); min-height:2.6em }
.pname a:hover { text-decoration:underline }
.pactions { gap:6px }
.pactions select,.size { width:100%; min-width:0; height:38px; color:var(--ink-3); font:600 14px var(--font-sans) }
.pactions select { border:1px solid var(--line); border-radius:6px; background:white; padding:0 6px }
.size { display:flex; align-items:center }
.pprice { margin:0; flex-wrap:wrap }
.stock { color:#18673c; font-size:12px; margin-bottom:4px }
.unavailable { color:#a02b25 }
.qty { padding:0; height:44px; border-color:var(--wine); color:var(--ink); font-weight:800 }
.qty button { width:42px; height:42px; font-size:22px; color:var(--wine) }
.addbtn:disabled { background:var(--bone-3); opacity:1 }
@media(max-width:760px){
  .product-card { padding:4px }
  .product-visual { height:clamp(144px,40vw,190px) }
  .pname { font-size:14px }
}
</style>
