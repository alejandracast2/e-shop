<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import { presentationRow, changes } from '@/utils/presentations'
import ProductForm from '@/components/ProductForm.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import { toErrorMessage } from '@/lib/api'
import { flattenCategoryOptions, slugify } from '@/utils/catalog'
import { normalizeProductImages } from '@/utils/productImages'
import { parseProductTags } from '@/utils/productTags'

const router = useRouter()
const auth = useAuthStore()
const admin = useAdminStore()

const loadingData = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const categoriesRaw = ref([])
const productTypes = ref([])
const definition = ref(null)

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

watch(
  () => form.title,
  (value) => {
    if (!form.slug) {
      form.slug = slugify(value)
    }
  },
)

const categoryOptions = computed(() => flattenCategoryOptions(categoriesRaw.value))

const stockHint = computed(() =>
  auth.canManageInventory
    ? ''
    : 'Solo el propietario o el administrador pueden ajustar el inventario.',
)

const loadDependencies = async () => {
  if (!auth.isAuthenticated) return

  loadingData.value = true
  errorMessage.value = ''

  try {
    const [categoryPayload, typePayload, attributes] = await Promise.all([
      admin.authorizedRequest('/admin/categories'),
      admin.authorizedRequest('/admin/product-types'),
      admin.authorizedRequest('/admin/attributes'),
    ])

    categoriesRaw.value = Array.isArray(categoryPayload) ? categoryPayload : []
    productTypes.value = Array.isArray(typePayload) ? typePayload : []
    definition.value = attributes.find(a => a.code === 'presentacion')
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudieron cargar las dependencias del formulario.')
  } finally {
    loadingData.value = false
  }
}

watch(
  () => admin.requestScopeKey,
  () => {
    void loadDependencies()
  },
  { immediate: true },
)

const createProduct = async () => {
  saving.value = true
  errorMessage.value = ''

  try {
    await admin.authorizedRequest('/admin/products', {
      method: 'POST',
      body: {
        title: form.title,
        slug: form.slug,
        brand: form.brand || undefined,
        description: form.description || undefined,
        images: normalizeProductImages(form.images),
        tags: parseProductTags(form.tagsText),
        status: form.status,
        categoryId: form.categoryId || undefined,
        productTypeId: form.productTypeId || undefined,
        presentations: changes(form.variants, auth.canManageInventory, definition.value),
      },
    })

    await router.push({ name: 'products' })
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'No se pudo crear el producto.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageHeader
    title="Nuevo producto"
    description="Completa la información del producto y elige si lo publicas o lo guardas como borrador."
  />

  <div v-if="loadingData" class="panel fade-in">
    <p class="muted">Cargando opciones del formulario...</p>
  </div>

  <ProductForm
    v-else
    :form="form"
    :definition="definition"
    :categories="categoryOptions"
    :product-types="productTypes"
    :loading="saving"
    :error-message="errorMessage"
    :disable-stock="!auth.canManageInventory"
    :stock-hint="stockHint"
    submit-label="Crear producto"
    loading-label="Creando..."
    @submit="createProduct"
  >
    <template #actions>
      <RouterLink class="btn btn-ghost" :to="{ name: 'products' }">Cancelar</RouterLink>
    </template>
  </ProductForm>
</template>
