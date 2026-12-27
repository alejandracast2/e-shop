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
  } catch (err) {
    if (current === revision) feedback.value = err.message
  }
}, { immediate: true })

function move(i, step) {
  feedback.value = ''
  const order = settings.value.order
  order.splice(i + step, 0, ...order.splice(i, 1))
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
    if (home === settings.value) feedback.value = 'Portada guardada. Recarga la tienda para ver los cambios.'
  })
}
</script>

<template>
  <h1>Portada de la tienda</h1>
  <p>Gestiona las imágenes y los enlaces de las promociones en <RouterLink to="/banners">Banners</RouterLink>.</p>
  <p v-if="!settings" role="status">{{ feedback || (!settings ? 'Cargando portada…' : '') }}</p>
  <form v-if="settings" @submit.prevent="save" @change="feedback = ''">
    <fieldset :disabled="busy">
      <section>
        <h2>Orden y visibilidad</h2>
        <p>Marca las secciones que quieres ocultar. Las que no tienen contenido se omiten automáticamente.</p>
        <div v-for="(key,i) in settings.order" :key="key" class="row">
          <strong>{{ labels[key] }}</strong>
          <label><input v-model="settings.hidden" type="checkbox" :value="key"> Ocultar</label>
          <template v-if="key !== 'contact'">
            <button type="button" :aria-label="'Subir '+labels[key]" :disabled="!i" @click="move(i,-1)">↑</button>
            <button type="button" :aria-label="'Bajar '+labels[key]" :disabled="i >= settings.order.length-2" @click="move(i,1)">↓</button>
          </template>
        </div>
      </section>
      <section>
        <h2>Recomendación de la casa</h2>
        <select v-model="settings.pick" aria-label="Producto recomendado">
          <option value="">Automática</option>
          <option v-for="p in products" :key="p.id" :value="p.id">{{ p.title }}</option>
        </select>
        <h2>Productos destacados</h2>
        <p>Elige hasta 12 en el orden deseado. Sin selección se muestran productos disponibles.</p>
        <div class="choices">
          <label v-for="p in products" :key="p.id"><input v-model="settings.featured" type="checkbox" :value="p.id"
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
    <button class="save" :disabled="busy">{{ busy ? 'Procesando…' : 'Guardar portada' }}</button>
    <span role="status">{{ feedback }}</span>
  </form>
</template>

<style scoped>
fieldset{border:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:20px;min-width:0}
section{background:white;color:#272b36;border-radius:18px;padding:20px;min-width:0}
h2{font-size:18px;margin:20px 0 10px}h2:first-child{margin-top:0}
.row{display:flex;align-items:center;gap:7px;padding:7px 0;border-bottom:1px solid #eee;flex-wrap:wrap}
strong{flex:1;font-size:14px}
button,select{padding:9px 12px;border:1px solid #ccc;border-radius:10px;cursor:pointer;background:white;color:#26232b}
select{width:100%}input{max-width:100%}input[type=file]{display:block}
button:disabled{opacity:.4;cursor:default}
label,p{font-size:14px}a{color:#79412e;text-decoration:underline}
.choices{display:grid;gap:8px;max-height:250px;overflow:auto}
.save{background:#332623;color:white;padding:14px 24px;margin:16px 12px 16px 0}
</style>
