<script setup>
import { computed, ref, watch } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { API_BASE_URL } from '@/lib/api'

const admin = useAdminStore()
const labels = {
  hero: 'Banner principal', benefits: 'Beneficios', categories: 'Categorías', best: 'Más vendidos',
  featured: 'Destacados', secondary: 'Banners secundarios', offers: 'Ofertas', pick: 'Recomendación de la casa',
  occasions: 'Compra por ocasión', brands: 'Marcas', recent: 'Vistos recientemente', info: 'Banners informativos',
  faq: 'Preguntas frecuentes', contact: 'Botón flotante de WhatsApp',
}
const settings = ref(null)
const products = ref([])
const search = ref('')
const saved = ref('')
const dirty = computed(() => JSON.stringify(settings.value) !== saved.value)
const matches = computed(() => products.value.filter(p =>
  p.title.toLowerCase().includes(search.value.trim().toLowerCase())
))
// Keep legacy settings in the payload for older storefronts.
const cantina = computed(() => admin.selectedStore?.slug === 'la-cantina')
const sections = computed(() => settings.value.order.filter(key =>
  !cantina.value || !['pick', 'faq'].includes(key)
))
function toggle(key) {
  const hidden = settings.value.hidden
  if (hidden.includes(key)) hidden.splice(hidden.indexOf(key), 1)
  else hidden.push(key)
}
const names = computed(() => [...new Set(products.value.map(p => p.brand).filter(Boolean))].sort())
const feedback = ref('')
const busy = ref(false)
const url = '/admin/banners/home'
let revision = 0

watch(() => admin.requestScopeKey, async () => {
  const current = ++revision
  settings.value = null
  busy.value = false
  feedback.value = ''
  try {
    const [home, items] = await Promise.all([admin.authorizedRequest(url), admin.authorizedRequest('/admin/products')])
    if (current !== revision) return
    products.value = items.filter(p => p.status === 'active')
    const active = id => products.value.some(p => p.id === id)
    home.featured = home.featured.filter(active)
    if (!active(home.pick)) home.pick = ''
    home.brands = home.brands.filter(b => names.value.includes(b.name))
    settings.value = home
    saved.value = JSON.stringify(home)
  } catch (err) {
    if (current === revision) feedback.value = err.message
  }
}, { immediate: true })

function move(i, step) {
  feedback.value = ''
  const order = settings.value.order
  const from = order.indexOf(sections.value[i])
  const to = order.indexOf(sections.value[i + step])
  if (from < 0 || to < 0 || order[to] === 'contact') return
  const key = order[from]
  order[from] = order[to]
  order[to] = key
}

async function run(action) {
  const current = revision
  busy.value = true
  feedback.value = ''
  try {
    await action()
  } catch (err) {
    if (current === revision) feedback.value = err.message
  } finally {
    if (current === revision) busy.value = false
  }
}

function upload(event, brand) {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  const body = new FormData()
  body.append('image', file)
  run(async () => {
    const result = await admin.authorizedRequest('/admin/banners/images', { method: 'POST', body })
    brand.logo = result.url
  })
}

function save() {
  const home = settings.value
  run(async () => {
    await admin.authorizedRequest(url, { method: 'PATCH', body: home })
    if (home !== settings.value) return
    saved.value = JSON.stringify(home)
    feedback.value = 'Portada guardada. Recarga la tienda para ver los cambios.'
  })
}
</script>

<template>
  <h1 class="title">Portada de la tienda</h1>
  <p>Gestiona las imágenes y los enlaces de las promociones en <RouterLink to="/banners">Banners</RouterLink>.</p>
  <p v-if="!settings" role="status">{{ feedback || (!settings ? 'Cargando portada…' : '') }}</p>
  <form v-if="settings" @submit.prevent="save" @change="feedback = ''">
    <fieldset :disabled="busy">
      <section>
        <h2>Orden y visibilidad</h2>
        <p>Activa las secciones que quieres mostrar y usa las flechas para ordenarlas. Las que no tienen contenido se omiten automáticamente.</p>
        <div v-for="(key,i) in sections" :key="key" class="row">
          <strong>{{ labels[key] }}</strong>
          <label><input type="checkbox" :checked="!settings.hidden.includes(key)" :aria-label="'Mostrar '+labels[key]" @change="toggle(key)"> {{ settings.hidden.includes(key) ? 'Oculta' : 'Visible' }}</label>
          <template v-if="key !== 'contact'">
            <button type="button" :aria-label="'Subir '+labels[key]" :disabled="!i" @click="move(i,-1)">↑</button>
            <button type="button" :aria-label="'Bajar '+labels[key]" :disabled="i >= sections.length-2" @click="move(i,1)">↓</button>
          </template>
        </div>
      </section>
      <section>
        <h2 v-if="!cantina">Recomendación de la casa</h2>
        <select v-if="!cantina" v-model="settings.pick" aria-label="Producto recomendado">
          <option value="">Automática</option>
          <option v-for="p in products" :key="p.id" :value="p.id">{{ p.title }}</option>
        </select>
        <h2>Productos destacados · {{ settings.featured.length }}/12</h2>
        <p>Elige hasta 12 en el orden deseado. Sin selección se muestran productos disponibles.</p>
        <input v-model="search" type="search" placeholder="Buscar producto" aria-label="Buscar producto">
        <div class="choices">
          <p v-if="!matches.length">No hay productos que coincidan.</p>
          <label v-for="p in matches" :key="p.id"><input v-model="settings.featured" type="checkbox" :value="p.id"
            :disabled="settings.featured.length >= 12 && !settings.featured.includes(p.id)"> {{ p.title }}
            <b v-if="settings.featured.includes(p.id)"> · {{ settings.featured.indexOf(p.id)+1 }}</b>
          </label>
        </div>
        <h2>Marcas destacadas</h2>
        <p>Elige hasta 12 marcas. Si no eliges ninguna, la tienda muestra los nombres del catálogo.</p>
        <select aria-label="Añadir marca" :disabled="settings.brands.length >= 12" @change="settings.brands.push({name:$event.target.value,logo:''}); $event.target.value=''">
          <option value="" disabled selected>Añadir marca</option>
          <option v-for="name in names" :key="name" :disabled="settings.brands.some(b=>b.name===name)">{{ name }}</option>
        </select>
        <div v-for="(brand,i) in settings.brands" :key="brand.name" class="row">
          <img v-if="brand.logo" :src="API_BASE_URL+brand.logo" width="50" alt="">
          <label>{{ brand.name }} · Logo opcional<input type="file" accept="image/png,image/jpeg,image/webp" @change="upload($event,brand)"></label>
          <button type="button" @click="settings.brands.splice(i,1)">Quitar</button>
        </div>
      </section>
    </fieldset>
    <div class="save">
      <span role="status">{{ feedback || (dirty ? 'Cambios sin guardar' : '') }}</span>
      <button class="btn btn-primary" :disabled="busy || !dirty">{{ busy ? 'Procesando…' : 'Guardar portada' }}</button>
    </div>
  </form>
</template>

<style scoped>
fieldset{border:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:20px;min-width:0}
section{background:white;border:1px solid var(--outline);border-radius:14px;padding:16px;min-width:0}
h2{font-size:18px;margin:20px 0 10px}h2:first-child{margin-top:0}
.row{display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid var(--outline);flex-wrap:wrap}
strong{flex:1;font-size:14px}
fieldset button,select,input[type=search]{padding:9px;border:1px solid var(--outline);border-radius:8px;background:white;color:var(--text)}
fieldset button{min-width:36px;cursor:pointer}
select,input[type=search]{width:100%}input{max-width:100%}input[type=file]{display:block}
button:disabled{opacity:.45;cursor:default}
label,p{font-size:14px;color:var(--muted)}a{color:var(--accent);text-decoration:underline}
.choices{display:grid;margin-top:8px;max-height:280px;overflow:auto}
.choices label{padding:7px 0;cursor:pointer}
.choices label:has(:checked){background:var(--accent-soft);color:var(--accent)}
.save{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;background:white;border:1px solid var(--outline);border-radius:12px;margin-top:12px;font-size:14px;flex-wrap:wrap}
</style>
