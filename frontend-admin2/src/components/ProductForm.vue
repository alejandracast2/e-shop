<script setup>
import { ref } from 'vue'
import PresentationEditor from './PresentationEditor.vue'
import CatalogImages from './CatalogImages.vue'

const invalidRows = ref(false)
const uploading = ref(false)
defineProps({
  definition: Object,
  form: {
    type: Object,
    required: true,
  },
  categories: {
    type: Array,
    default: () => [],
  },
  productTypes: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  submitLabel: {
    type: String,
    required: true,
  },
  loadingLabel: {
    type: String,
    default: 'Guardando...',
  },
  errorMessage: {
    type: String,
    default: '',
  },
  disableStock: {
    type: Boolean,
    default: false,
  },
  stockHint: {
    type: String,
    default: '',
  },
})

defineEmits(['submit'])

</script>

<template>
  <form class="panel fade-in" @submit.prevent="!loading && !invalidRows && !uploading && $emit('submit')">
    <fieldset :disabled="loading" style="border:0;margin:0;padding:0">
    <h2 style="font-size:20px;margin-top:0">Información general</h2>
    <div class="field-grid">
      <label class="field field--full">
        <span>Nombre del producto</span>
        <input v-model.trim="form.title" type="text" required />
      </label>

      <label class="field">
        <span>Identificador en la URL</span>
        <input v-model.trim="form.slug" type="text" required />
      </label>

      <label class="field">
        <span>Marca</span>
        <input v-model.trim="form.brand" type="text" />
      </label>

      <label class="field">
        <span>Categoría</span>
        <select v-model="form.categoryId">
          <option value="">Sin categoría</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.label || category.name }}
          </option>
        </select>
      </label>

      <label class="field">
        <span>Tipo de producto</span>
        <select v-model="form.productTypeId">
          <option value="">Sin tipo</option>
          <option v-for="type in productTypes" :key="type.id" :value="type.id">
            {{ type.name }}
          </option>
        </select>
      </label>

      <label class="field field--full">
        <span>Descripción</span>
        <textarea v-model.trim="form.description" rows="4" />
      </label>

      <div class="field field--full">
        <span>Imágenes del producto</span>
        <CatalogImages v-model="form.images" multiple :disabled="loading" @uploading="uploading = $event" />
      </div>

      <label class="field field--full">
        <span>Etiquetas</span>
        <input
          v-model.trim="form.tagsText"
          type="text"
          placeholder="15%, nuevo, edicion limitada"
        />
      </label>

      <label class="field">
        <span>Estado</span>
        <select v-model="form.status">
          <option value="active">Activo</option>
          <option value="draft">Borrador</option>
          <option value="archived">Archivado</option>
        </select>
      </label>
    </div>

    <PresentationEditor @invalid="invalidRows = $event" :rows="form.variants" :definition="definition" :disable-stock="disableStock" />
    </fieldset>
    <p v-if="stockHint" class="muted">{{ stockHint }}</p>
    <div v-if="errorMessage" class="status-message status-message--error">{{ errorMessage }}</div>

    <div class="actions-row">
      <button class="btn btn-primary" type="submit" :disabled="loading || uploading || invalidRows">
        {{ loading ? loadingLabel : submitLabel }}
      </button>
      <slot name="actions" />
    </div>
  </form>
</template>
