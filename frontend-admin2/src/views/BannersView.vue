<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { flattenCategories } from '@/utils/catalog'
import PageHeader from '@/components/PageHeader.vue'
import { API_BASE_URL, toErrorMessage } from '@/lib/api'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const admin = useAdminStore()

const createEmptyForm = () => ({
  placement: 'main',
  durationSeconds: 6,
  imageOnly: false,
  title: '',
  subtitle: '',
  imageUrl: '',
  mobileImageUrl: '',
  ctaLabel: '',
  ctaUrl: '',
  altText: '',
  position: 0,
  isActive: true,
  startsAt: '',
  endsAt: '',
})

const editor = ref(false)
const banners = ref([])
const loading = ref(false)
const saving = ref(false)
const deletingId = ref('')
const togglingId = ref('')
const editingId = ref('')
const feedback = ref('')
const feedbackType = ref('success')
const form = reactive(createEmptyForm())

const placements = { main: 'Principal', secondary: 'Secundario', info: 'Informativo' }
const imageFields = { imageUrl: 'Escritorio', mobileImageUrl: 'Celular (opcional)' }
const imageSrc = url => url?.startsWith('/') ? API_BASE_URL + url : url
const phone = ref(false)
const uploading = ref(false)
const dragged = ref('')
const target = ref('none')
const products = ref([])
const categories = ref([])
const targets = computed(() => {
  if (target.value === 'product') return products.value.filter(p => p.status === 'active')
    .map(p => ({ label: p.title, url: '/products?product=' + p.id }))
  return categories.value.filter(c => c.isActive).map(c => {
    const parent = categories.value.find(p => p.id === c.parentId)
    return { label: parent ? parent.name + ' / ' + c.name : c.name, url: '/products?category=' + c.id }
  })
})
function changeTarget() {
  form.ctaUrl = target.value === 'catalog' ? '/products' : ''
  form.ctaLabel = { none: '', catalog: 'Ver catálogo', category: 'Ver selección', product: 'Ver producto', custom: 'Ver más' }[target.value]
}

async function upload(event, field) {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  if (file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    return setFeedback('Usa una imagen JPG, PNG o WebP de hasta 5 MB.', 'error')
  }
  const scope = admin.requestScopeKey
  const current = editingId.value
  uploading.value = true
  try {
    const bitmap = await createImageBitmap(file)
    bitmap.close()
    if (scope !== admin.requestScopeKey) return
    const body = new FormData()
    body.append('image', file)
    const result = await admin.authorizedRequest('/admin/banners/images', { method: 'POST', body })
    if (scope === admin.requestScopeKey && current === editingId.value) {
      form[field] = result.url
      phone.value = field === 'mobileImageUrl'
      feedback.value = ''
    }
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudo subir la imagen.'), 'error')
  } finally {
    uploading.value = false
  }
}

async function move(id, index) {
  const rows = [...banners.value]
  const from = rows.findIndex(row => row.id === id)
  dragged.value = ''
  if (saving.value || from < 0 || index < 0 || index >= rows.length || from === index) return
  rows.splice(index, 0, rows.splice(from, 1)[0])
  saving.value = true
  try {
    await admin.authorizedRequest('/admin/banners/reorder', { method: 'POST', body: { ids: rows.map(row => row.id) } })
    await loadBanners()
    if (editingId.value) form.position = banners.value.find(row => row.id === editingId.value)?.position ?? 0
    setFeedback('Orden actualizado.')
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudo ordenar.'), 'error')
  } finally {
    saving.value = false
  }
}

const setFeedback = (message, type = 'success') => {
  feedback.value = message
  feedbackType.value = type
}

const toDateTimeInput = (value) => {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

const normalizeOptional = (value) => {
  const normalized = value.trim()
  return normalized || null
}

const toIsoDate = (value) => (value ? new Date(value).toISOString() : null)

const resetForm = () => {
  editor.value = false
  target.value = 'none'
  phone.value = false
  Object.assign(form, createEmptyForm())
  editingId.value = ''
}

const loadBanners = async () => {
  if (!auth.isAuthenticated) return

  loading.value = true
  const scope = admin.requestScopeKey

  try {
    const payload = await admin.authorizedRequest('/admin/banners')
    if (scope !== admin.requestScopeKey) return
    banners.value = Array.isArray(payload) ? payload : []
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudieron cargar los banners.'), 'error')
  } finally {
    loading.value = false
  }
}

watch(
  () => admin.requestScopeKey,
  () => {
    resetForm()
    banners.value = []
    products.value = []
    categories.value = []
    void loadBanners()
    const scope = admin.requestScopeKey
    Promise.all(['/admin/products', '/admin/categories'].map(path => admin.authorizedRequest(path)))
      .then(([items, groups]) => {
        if (scope !== admin.requestScopeKey) return
        products.value = items
        categories.value = flattenCategories(groups)
      }).catch(() => setFeedback('No se pudieron cargar los destinos del catálogo.', 'error'))
  },
  { immediate: true },
)

const validateDates = () => {
  if (!form.startsAt || !form.endsAt) return true

  if (new Date(form.endsAt) > new Date(form.startsAt)) return true

  setFeedback('La fecha de finalizacion debe ser posterior a la de inicio.', 'error')
  return false
}

const buildPayload = () => ({
  placement: form.placement,
  durationSeconds: form.durationSeconds,
  imageOnly: form.imageOnly,
  title: form.title.trim(),
  subtitle: normalizeOptional(form.subtitle),
  imageUrl: form.imageUrl.trim(),
  mobileImageUrl: normalizeOptional(form.mobileImageUrl),
  ctaLabel: form.imageOnly ? null : normalizeOptional(form.ctaLabel),
  ctaUrl: normalizeOptional(form.ctaUrl),
  altText: normalizeOptional(form.altText),
  position: Number(form.position || 0),
  isActive: form.isActive,
  startsAt: toIsoDate(form.startsAt),
  endsAt: toIsoDate(form.endsAt),
})

const saveBanner = async () => {
  if (uploading.value || saving.value || !validateDates()) return
  if (['product', 'category'].includes(target.value) && !targets.value.some(t => t.url === form.ctaUrl)) {
    setFeedback('Elige un destino activo de esta tienda.', 'error')
    return
  }

  saving.value = true
  feedback.value = ''

  try {
    const isEditing = Boolean(editingId.value)
    await admin.authorizedRequest(isEditing ? `/admin/banners/${editingId.value}` : '/admin/banners', {
      method: isEditing ? 'PATCH' : 'POST',
      body: buildPayload(),
    })

    setFeedback(isEditing ? 'Banner actualizado.' : 'Banner creado.')
    resetForm()
    await loadBanners()
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudo guardar el banner.'), 'error')
  } finally {
    saving.value = false
  }
}

const editBanner = (banner) => {
  editor.value = true
  editingId.value = banner.id
  phone.value = false
  form.placement = banner.placement || 'main'
  form.durationSeconds = banner.durationSeconds || 6
  target.value = !banner.ctaUrl ? 'none' : banner.ctaUrl === '/products' ? 'catalog'
    : banner.ctaUrl.startsWith('/products?product=') ? 'product'
    : banner.ctaUrl.startsWith('/products?category=') ? 'category' : 'custom'
  window.scrollTo({ top: 0, behavior: 'smooth' })
  form.imageOnly = banner.imageOnly === true
  form.title = banner.title || ''
  form.subtitle = banner.subtitle || ''
  form.imageUrl = banner.imageUrl || ''
  form.mobileImageUrl = banner.mobileImageUrl || ''
  form.ctaLabel = banner.ctaLabel || ''
  form.ctaUrl = banner.ctaUrl || ''
  form.altText = banner.altText || ''
  form.position = Number(banner.position || 0)
  form.isActive = banner.isActive !== false
  form.startsAt = toDateTimeInput(banner.startsAt)
  form.endsAt = toDateTimeInput(banner.endsAt)
  feedback.value = ''
}

const toggleBanner = async (banner) => {
  togglingId.value = banner.id
  feedback.value = ''

  try {
    await admin.authorizedRequest(`/admin/banners/${banner.id}`, {
      method: 'PATCH',
      body: { isActive: banner.isActive === false },
    })
    setFeedback(banner.isActive === false ? 'Banner activado.' : 'Banner desactivado.')
    await loadBanners()
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudo actualizar el estado.'), 'error')
  } finally {
    togglingId.value = ''
  }
}

const removeBanner = async (banner) => {
  if (!window.confirm(`Eliminar el banner “${banner.title}”? Esta accion se puede restaurar solo desde base de datos.`)) {
    return
  }

  deletingId.value = banner.id
  feedback.value = ''

  try {
    await admin.authorizedRequest(`/admin/banners/${banner.id}`, { method: 'DELETE' })
    if (editingId.value === banner.id) resetForm()
    setFeedback('Banner eliminado.')
    await loadBanners()
  } catch (error) {
    setFeedback(toErrorMessage(error, 'No se pudo eliminar el banner.'), 'error')
  } finally {
    deletingId.value = ''
  }
}

const publicationStatus = (banner) => {
  if (banner.isActive === false) return 'Inactivo'

  const now = Date.now()
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) return 'Programado'
  if (banner.endsAt && new Date(banner.endsAt).getTime() <= now) return 'Finalizado'
  return 'Publicado'
}
</script>

<template>
  <PageHeader
    title="Banners"
    description="Crea promociones por tienda, define su visibilidad y programa su vigencia."
  >
    <template #actions>
      <button v-if="!editor" class="btn btn-primary" @click="resetForm(); editor = true; feedback = ''">+ Nuevo banner</button>
      <button v-else class="btn btn-ghost" :disabled="saving || uploading" @click="resetForm">Volver a la lista</button>
    </template>
  </PageHeader>

  <div role="status"
    v-if="feedback"
    class="status-message fade-in"
    :class="feedbackType === 'error' ? 'status-message--error' : 'status-message--success'"
  >
    {{ feedback }}
  </div>

  <section v-if="editor" class="banner-layout fade-in">
    <form class="panel" @submit.prevent="saveBanner">
      <div class="form-heading">
        <div>
          <h2>{{ editingId ? 'Editar banner' : 'Nuevo banner' }}</h2>
          <p class="muted">Sube imágenes JPG, PNG o WebP de hasta 5 MB o pega una URL.</p>
        </div>

      </div>

      <label class="checkbox-row">
        <input v-model="form.imageOnly" type="checkbox" />
        <span>Solo imagen</span>
      </label>
      <p v-if="form.imageOnly" class="muted">Usa una imagen con el texto integrado. Elige un destino para que toda la imagen sea un enlace.</p>
      <div class="field-grid">
        <label class="field">
          <span>{{ form.imageOnly ? 'Nombre interno' : 'Título' }}</span>
          <input v-model.trim="form.title" type="text" maxlength="160" required />
        </label>

        <label class="field">
          <span>Posición</span>
          <input v-model.number="form.position" type="number" min="0" required />
        </label>

        <label v-if="!form.imageOnly" class="field field--full">
          <span>Texto secundario</span>
          <textarea v-model.trim="form.subtitle" rows="3" placeholder="Describe la promoción o colección." />
        </label>

        <label class="field">Ubicación
          <select v-model="form.placement">
            <option v-for="(name, key) in placements" :key="key" :value="key">{{ name }}</option>
          </select>
        </label>
        <label v-if="form.placement === 'main'" class="field">Duración en segundos
          <input v-model.number="form.durationSeconds" type="number" min="3" max="60" required />
        </label>
        <div v-for="(label, field) in imageFields" :key="field" class="field field--full">
          <label :for="field">{{ label }}</label>
          <input :id="field" type="file" accept="image/png,image/jpeg,image/webp" :disabled="uploading || saving" @change="upload($event, field)" />
          <div v-if="form[field].startsWith('/storefront/banner-images/')" class="actions-row">
            <span>Imagen subida</span>
            <button type="button" class="btn btn-ghost" @click="form[field] = ''">Quitar</button>
          </div>
          <input v-else v-model.trim="form[field]" type="url" :aria-label="'URL de imagen · ' + label" placeholder="https://…" :required="field === 'imageUrl'" />
        </div>
        <label class="field">Destino
          <select v-model="target" @change="changeTarget">
            <option value="none">Sin enlace</option>
            <option value="catalog">Catálogo completo</option>
            <option value="category">Categoría o subcategoría</option>
            <option value="product">Producto</option>
            <option value="custom">Enlace personalizado</option>
          </select>
        </label>
        <label v-if="!form.imageOnly && target !== 'none'" class="field">Texto del botón
          <input v-model.trim="form.ctaLabel" type="text" maxlength="80" required />
        </label>
        <label v-if="target === 'category' || target === 'product'" class="field field--full">
          {{ target === 'category' ? 'Categoría' : 'Producto' }}
          <select v-model="form.ctaUrl" required>
            <option value="" disabled>Selecciona un destino</option>
            <option v-for="item in targets" :key="item.url" :value="item.url">{{ item.label }}</option>
          </select>
        </label>
        <label v-if="target === 'custom'" class="field field--full">Enlace
          <input v-model.trim="form.ctaUrl" required placeholder="/products o https://…" />
        </label>

        <label class="field field--full">
          <span>Texto alternativo de imagen</span>
          <input v-model.trim="form.altText" type="text" maxlength="240" placeholder="Descripción accesible de la imagen" />
        </label>

        <label class="field">
          <span>Inicio de publicación</span>
          <input v-model="form.startsAt" type="datetime-local" />
        </label>

        <label class="field">
          <span>Fin de publicación</span>
          <input v-model="form.endsAt" type="datetime-local" />
        </label>
      </div>

      <label class="checkbox-row">
        <input v-model="form.isActive" type="checkbox" />
        <span>Banner activo</span>
      </label>

      <div class="actions-row">
        <button class="btn btn-primary" type="submit" :disabled="saving || uploading">
          {{ uploading ? 'Subiendo…' : saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear banner' }}
        </button>
      </div>
    </form>

    <article class="panel preview-panel">
      <h2>Vista previa</h2>
      <div class="actions-row devices">
        <button v-for="(name, i) in ['Escritorio', 'Celular']" :key="name" class="btn" :class="phone === !!i ? 'btn-primary' : 'btn-ghost'" @click="phone = !!i">{{ name }}</button>
      </div>
      <div v-if="form.imageUrl" class="image-preview" :class="{ phone, compact: form.placement !== 'main', artwork: form.imageOnly }">
        <img :src="imageSrc(phone && form.mobileImageUrl || form.imageUrl)" :alt="form.altText || form.title || 'Vista previa del banner'" />
        <div v-if="!form.imageOnly" class="image-preview__overlay">
          <strong>{{ form.title || 'Título del banner' }}</strong>
          <span v-if="form.subtitle">{{ form.subtitle }}</span>
          <span v-if="form.ctaLabel" class="preview-cta">{{ form.ctaLabel }}</span>
        </div>
      </div>
      <div v-else class="empty-preview">Sube una imagen o pega su URL para ver el resultado.</div>
    </article>
  </section>

  <section v-else-if="loading" class="panel fade-in">
    <p class="muted">Cargando banners...</p>
  </section>

  <section v-else class="panel fade-in">
    <div class="table-heading">
      <div>
        <h2>Banners de la tienda</h2>
        <p class="muted">Arrastra las filas o usa las flechas. El orden se aplica dentro de cada ubicación.</p>
      </div>
      <span class="pill">{{ banners.length }} total</span>
    </div>

    <div v-if="banners.length" class="table-wrap">
      <table class="table banner-table responsive">
        <thead>
          <tr>
            <th>Imagen</th>
            <th>Banner</th>
            <th>Destino</th>
            <th>Clics</th>
            <th>Orden</th>
            <th>Vigencia</th>
            <th>Estado</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(banner, index) in banners" :key="banner.id" draggable="true"
            @dragstart="dragged = banner.id; $event.dataTransfer.setData('text/plain', banner.id)"
            @dragover.prevent @drop.prevent="move(dragged, index)" @dragend="dragged = ''">
            <td>
              <img class="banner-thumb" :src="imageSrc(banner.imageUrl)" draggable="false" :alt="banner.altText || banner.title" />
            </td>
            <td>
              <strong>{{ banner.title }}</strong><div class="muted">{{ placements[banner.placement] }}</div>
              <p v-if="banner.subtitle" class="cell-copy">{{ banner.subtitle }}</p>
            </td>
            <td data-label="Destino">
              <template v-if="banner.ctaUrl">
                <strong>{{ banner.imageOnly ? 'Imagen enlazada' : banner.ctaLabel }}</strong>
                <span v-if="banner.ctaUrl.startsWith('/')" class="destination-link" :title="banner.ctaUrl">{{ banner.ctaUrl }}</span>
                <a v-else :href="banner.ctaUrl" target="_blank" rel="noopener noreferrer" class="destination-link">
                  {{ banner.ctaUrl }}
                </a>
              </template>
              <span v-else>-</span>
            </td>
            <td data-label="Clics">{{ banner.clicks || 0 }}</td>
            <td data-label="Orden">
              <button type="button" :disabled="saving || !index" aria-label="Subir banner" @click="move(banner.id, index - 1)">↑</button>
              {{ banner.position }}
              <button type="button" :disabled="saving || index === banners.length - 1" aria-label="Bajar banner" @click="move(banner.id, index + 1)">↓</button>
            </td>
            <td data-label="Vigencia">
              <div>{{ banner.startsAt ? new Date(banner.startsAt).toLocaleString() : 'Inmediata' }}</div>
              <div class="muted">{{ banner.endsAt ? `Hasta ${new Date(banner.endsAt).toLocaleString()}` : 'Sin fecha final' }}</div>
            </td>
            <td data-label="Estado"><span class="pill">{{ publicationStatus(banner) }}</span></td>
            <td>
              <div class="actions-row">
                <button class="btn btn-ghost" type="button" @click="editBanner(banner)">Editar</button>
                <button
                  class="btn btn-ghost"
                  type="button"
                  :disabled="togglingId === banner.id"
                  @click="toggleBanner(banner)"
                >
                  {{ banner.isActive === false ? 'Activar' : 'Desactivar' }}
                </button>
                <button
                  class="btn btn-danger"
                  type="button"
                  :disabled="deletingId === banner.id"
                  @click="removeBanner(banner)"
                >
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="empty-state">Todavía no hay banners para esta tienda.</div>
  </section>
</template>

<style scoped>
.banner-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(280px, 0.85fr);
  gap: 18px;
  margin-bottom: 18px;
}

.form-heading,
.table-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

h2 {
  margin: 0;
}

.form-heading p,
.table-heading p {
  margin: 6px 0 0;
}

.checkbox-row {
  margin: 18px 0;
}

.preview-panel {
  min-width: 0;
}

.image-preview {
  position: relative;
  overflow: hidden;
  min-height: 260px;
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
}

.image-preview img {
  display: block;
  width: 100%;
  min-height: 260px;
  object-fit: cover;
}

.image-preview__overlay {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  gap: 8px;
  padding: 20px;
  color: #fff;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.8));
}

.preview-cta {
  width: fit-content;
  padding: 7px 12px;
  border-radius: 999px;
  background: #fff;
  color: #1b1b1b;
  font-size: 0.85rem;
  font-weight: 700;
}

.empty-preview {
  display: grid;
  min-height: 260px;
  place-items: center;
  padding: 24px;
  border: 1px dashed var(--outline);
  border-radius: var(--radius-lg);
  color: var(--muted);
  text-align: center;
}

.banner-table {
  min-width: 950px;
}

.banner-thumb {
  display: block;
  width: 112px;
  height: 62px;
  border-radius: 10px;
  object-fit: cover;
  background: var(--surface-muted);
}

.cell-copy {
  max-width: 270px;
  margin: 6px 0 0;
  color: var(--muted);
}

.destination-link {
  display: block;
  max-width: 180px;
  margin-top: 4px;
  overflow: hidden;
  color: var(--color-accent);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 1120px) {
  .banner-layout {
    grid-template-columns: 1fr;
  }
}
.devices { margin: 16px 0; }
.image-preview { aspect-ratio: 3; min-height: 0; container-type: inline-size; }
.image-preview.compact { aspect-ratio: 2; }
.image-preview.phone { aspect-ratio: 4/5; max-width: 310px; margin: auto; }
.image-preview img { position: absolute; inset: 0; height: 100%; min-height: 0; }
.image-preview__overlay { inset: 0; align-content: center; justify-items: start; padding: 6%; background: linear-gradient(90deg,#180d0cda,transparent); font-size: 2cqw; gap: 1.4cqw; overflow-wrap: anywhere; }
.image-preview__overlay strong { font: bold 4cqw Georgia, serif; }
.image-preview__overlay > * { max-width: 68%; }
.preview-cta { font-size: inherit; padding: 1cqw 2cqw; }
.phone .image-preview__overlay { align-content: end; background: linear-gradient(transparent,#180d0cdd); font-size: 4cqw; }
.phone .image-preview__overlay strong { font-size: 8cqw; }
.phone .image-preview__overlay > * { max-width: 100%; }
.banner-table tbody tr { cursor: grab; }
.banner-table button[aria-label] { cursor: pointer; padding: 5px; }
.image-preview.artwork { aspect-ratio: auto; border-radius: 0; background: transparent; }
.image-preview.artwork img { position: static; height: auto; object-fit: contain; }

.image-preview:not(.artwork) { background:#003da5; aspect-ratio:3.2 }
.image-preview:not(.artwork) img { left:auto; right:0; width:46%; object-fit:cover; object-position:center 53%; clip-path:polygon(9% 0,100% 0,100% 100%,0 100%) }
.image-preview:not(.artwork) .image-preview__overlay { background:none; padding:5%; width:54%; font-size:1.65cqw }
.image-preview__overlay > * { max-width:100% }
.image-preview__overlay strong { font:900 5cqw/1.05 Montserrat, sans-serif; letter-spacing:-.045em; text-wrap:balance }
.preview-cta { color:#00245d; background:#ffca28; border-radius:6px }
.image-preview.phone:not(.compact,.artwork) { aspect-ratio:4/5 }
.image-preview.phone:not(.compact,.artwork) img { height:49%; width:100%; clip-path:none }
.image-preview.phone:not(.compact,.artwork) .image-preview__overlay { top:49%; width:100%; font-size:4cqw; align-content:center }
.phone .image-preview__overlay strong { font-size:8cqw }
.image-preview.compact:not(.artwork) { aspect-ratio:2.4; background:#eaf2ff }
.image-preview.compact:not(.artwork) img { width:36%; object-fit:contain; clip-path:none; mix-blend-mode:multiply; padding:3% }
.image-preview.compact .image-preview__overlay { width:64%; color:#00245d; font-size:2.5cqw }
.compact .image-preview__overlay strong { font-size:6cqw }
.compact .image-preview__overlay span:not(.preview-cta) { order:-1; text-transform:uppercase }
.compact .preview-cta { background:none; padding:0 }
</style>
