<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import { presentationRow, changes } from '@/utils/presentations'
import ProductForm from '@/components/ProductForm.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { toErrorMessage } from '@/lib/api'
import { flattenCategoryOptions } from '@/utils/catalog'
import { normalizeProductImages } from '@/utils/productImages'
import { formatProductTags, parseProductTags } from '@/utils/productTags'

const route = useRoute()
const auth = useAuthStore()
const admin = useAdminStore()

const loadingData = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const categoriesRaw = ref([])
const productTypes = ref([])
const definition = ref(null)
const product = ref(null)

const form = reactive({
  title: '',
  slug: '',
  brand: '',
  variants: [presentationRow()],
  categoryId: '',
  productTypeId: '',
  description: '',
  images: [],
  tagsText: '',

  status: 'active',
})

const categoryOptions = computed(() => flattenCategoryOptions(categoriesRaw.value))
const stockHint = computed(() =>
  auth.canManageInventory
    ? ''
    : 'Puedes editar los datos del producto, pero no el stock porque tu rol no administra inventario.',
)

function generalFields() {
  return {
    title: form.title, slug: form.slug, brand: form.brand || null,
    description: form.description || null, images: normalizeProductImages(form.images),
    tags: parseProductTags(form.tagsText), status: form.status,
    categoryId: form.categoryId || null, productTypeId: form.productTypeId || null,
  }
}
let initialFields = {}

const applyProductToForm = (value) => {
  if (!value) return

  form.variants = (value.variants || []).map(presentationRow)
  form.title = value.title || ''
  form.slug = value.slug || ''
  form.brand = value.brand || ''
  form.categoryId = value.category?.id || ''
  form.productTypeId = value.productTypeId || ''
  form.description = value.description || ''
  form.images = normalizeProductImages(value.images)
  form.tagsText = formatProductTags(value.tags)
  form.status = value.status || 'active'
  initialFields = generalFields()
}

const loadDependencies = async () => {
  const [categoryPayload, typePayload, attributes] = await Promise.all([
    admin.authorizedRequest('/admin/categories'),
    admin.authorizedRequest('/admin/product-types'),
    admin.authorizedRequest('/admin/attributes'),
  ])

  categoriesRaw.value = Array.isArray(categoryPayload) ? categoryPayload : []
  productTypes.value = Array.isArray(typePayload) ? typePayload : []
  definition.value = attributes.find(a => a.code === 'presentacion')
}

const loadProduct = async () => {
  if (!auth.isAuthenticated) return

  loadingData.value = true
  errorMessage.value = ''
  successMessage.value = ''
  product.value = null

  try {
    await loadDependencies()
    product.value = await admin.authorizedRequest(`/admin/products/${route.params.id}`)
    applyProductToForm(product.value)
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudo cargar el producto.')
    product.value = null
  } finally {
    loadingData.value = false
  }
}

watch(
  () => [admin.requestScopeKey, route.params.id],
  () => {
    void loadProduct()
  },
  { immediate: true },
)

const updateProduct = async () => {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const body = {}
    for (const [key, value] of Object.entries(generalFields())) {
      if (JSON.stringify(value) !== JSON.stringify(initialFields[key])) body[key] = value
    }
    const rows = changes(form.variants, auth.canManageInventory, definition.value)
    if (rows.length) body.presentations = rows
    if (!Object.keys(body).length) {
      successMessage.value = 'No hay cambios pendientes.'
      return
    }
    const saved = await admin.authorizedRequest(`/admin/products/${product.value.id}`, { method: 'PATCH', body })
    if (saved.id !== route.params.id) return
    product.value = saved
    applyProductToForm(saved)
    successMessage.value = 'Cambios guardados.'
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron guardar los cambios.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageHeader
    title="Editar producto"
    description="Cambia los precios, códigos y existencias de cada presentación y guarda todo al final."
  />

  <div v-if="errorMessage" class="status-message status-message--error fade-in">
    {{ errorMessage }}
  </div>

  <div v-if="loadingData" class="panel fade-in">
    <p class="muted">Cargando producto...</p>
  </div>

  <template v-else-if="product">
    <div v-if="successMessage" class="status-message status-message--success fade-in">{{ successMessage }}</div>

    <ProductForm
      :form="form"
      :definition="definition"
      :categories="categoryOptions"
      :product-types="productTypes"
      :loading="saving"
      :error-message="errorMessage"
      :disable-stock="!auth.canManageInventory"
      :stock-hint="stockHint"
      submit-label="Guardar cambios"
      loading-label="Guardando..."
      @submit="updateProduct"
    >
      <template #actions>
        <RouterLink class="btn btn-ghost" :to="{ name: 'products' }">Volver</RouterLink>
      </template>
    </ProductForm>
  </template>

  <section v-else class="panel fade-in">
    <div class="empty-state">No fue posible abrir este producto.</div>
  </section>
</template>
