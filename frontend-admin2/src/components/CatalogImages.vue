<script setup>
import { computed, ref } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { catalogImageUrl } from '@/utils/productImages'

const props = defineProps({
  modelValue: { type: [String, Array], required: true },
  multiple: Boolean,
  disabled: Boolean,
})
const emit = defineEmits(['update:modelValue', 'uploading'])
const admin = useAdminStore()
const picker = ref(null)
const progress = ref('')
const error = ref('')
const link = ref('')
const showLink = ref(false)
const images = computed(() => props.multiple ? props.modelValue :
  (props.modelValue ? [{ url: props.modelValue }] : []))
const locked = computed(() => props.disabled || !!progress.value)

function update(list) {
  emit('update:modelValue', props.multiple
    ? list.map((image, sortOrder) => ({ ...image, sortOrder, isCover: sortOrder === 0 }))
    : list[0]?.url || '')
}
function add(url) {
  update(props.multiple ? [...images.value, { url }] : [{ url }])
  link.value = ''
  showLink.value = false
}
function addLink() {
  try {
    const url = new URL(link.value)
    if (['http:', 'https:'].includes(url.protocol)) {
      error.value = ''
      add(url.href)
      return
    }
  } catch { /* Show the same hint for incomplete links. */ }
  error.value = 'Escribe una dirección que empiece por https:// o http://.'
}
async function upload(event) {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length || locked.value) return
  error.value = ''
  const invalid = files.find(file => !['image/jpeg','image/png','image/webp'].includes(file.type)
    || !file.size || file.size > 5 * 1024 * 1024)
  if (invalid) {
    error.value = 'No se subió la selección. Revisa ' + invalid.name + ' (JPG, PNG o WebP de hasta 5 MB).'
    return
  }
  emit('uploading', true)
  const scope = admin.requestScopeKey
  try {
    for (const [i, file] of files.entries()) {
      progress.value = 'Subiendo ' + (i + 1) + ' de ' + files.length + '…'
      const body = new FormData()
      body.append('image', file)
      const result = await admin.authorizedRequest('/admin/banners/images', { method: 'POST', body })
      if (admin.requestScopeKey !== scope) return
      add(result.url)
    }
  } catch (err) {
    error.value = err.message || 'No se pudo subir la imagen. Inténtalo de nuevo.'
  } finally {
    progress.value = ''
    emit('uploading', false)
  }
}
</script>

<template>
  <div class="gallery">
    <input ref="picker" hidden type="file" accept="image/jpeg,image/png,image/webp" :multiple="multiple" :disabled="locked" @change="upload">
    <div class="controls">
      <button type="button" class="btn btn-ghost" :disabled="locked" @click="picker.click()">
        {{ multiple ? 'Subir fotos' : modelValue ? 'Cambiar imagen' : 'Subir imagen' }}
      </button>
      <button type="button" class="link" :disabled="locked" :aria-expanded="showLink" @click="showLink = !showLink; error = ''; link = ''">
        {{ showLink ? 'Cancelar' : 'Usar enlace' }}
      </button>
    </div>
    <small class="muted" role="status">{{ progress || 'JPG, PNG o WebP · Hasta 5 MB por imagen' }}</small>
    <div v-if="showLink" class="controls">
      <input v-model.trim="link" type="url" placeholder="https://…" aria-label="Enlace de la imagen" :disabled="locked" @keydown.enter.prevent="addLink">
      <button type="button" class="btn btn-ghost" :disabled="locked || !link" @click="addLink">Aplicar</button>
    </div>
    <small v-if="error" role="alert">{{ error }}</small>
    <div v-if="images.length" class="photos">
      <div v-for="(image, i) in images" :key="i" class="photo">
        <img :src="catalogImageUrl(image.url)" :alt="'Imagen ' + (i+1)">
        <strong v-if="multiple && !i">Portada</strong>
        <button v-else-if="multiple" type="button" class="link" :disabled="locked" @click="update([image, ...images.filter((_, n) => n !== i)])">Hacer portada</button>
        <button class="link remove" type="button" :disabled="locked" :aria-label="'Quitar imagen ' + (i+1)" @click="update(images.filter((_, n) => n !== i))">Quitar</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.gallery{display:grid;gap:9px;min-width:0;white-space:normal}
.gallery input[hidden]{display:none}
.controls,.photos{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.controls input{min-width:0;flex:1 1 150px;border:1px solid var(--outline);border-radius:8px;padding:10px}
.photo{display:grid;justify-items:center;border:1px solid var(--outline);padding:8px;border-radius:10px;gap:5px;font-size:13px}
.photo img{width:122px;height:104px;object-fit:contain}
.link{border:0;background:transparent;cursor:pointer;color:var(--accent);font-size:13px;font-weight:700;padding:5px}
.link:hover{text-decoration:underline}
.link:disabled{opacity:.5;cursor:default}
.remove,[role=alert]{color:var(--danger);overflow-wrap:anywhere}
</style>
