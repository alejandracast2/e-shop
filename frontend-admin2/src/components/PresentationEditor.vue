<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { presentationRow } from '@/utils/presentations'

const props = defineProps({ rows: Array, definition: Object, disableStock: Boolean })
const list = ref(null)
const options = computed(() => [...(props.definition?.options || [])].sort((a,b) => a.sortOrder - b.sortOrder))
const duplicated = computed(() => {
  for (const key of ['sku','barcode']) {
    const codes = props.rows.map(row => row[key].trim().toLowerCase()).filter(Boolean)
    if (new Set(codes).size !== codes.length) return key === 'sku' ? 'El SKU está repetido.' : 'El código de barras está repetido.'
  }
  return ''
})
const emit = defineEmits(['invalid'])
watch(duplicated, value => emit('invalid', Boolean(value)), { immediate: true })
async function add() {
  props.rows.push(presentationRow())
  await nextTick()
  list.value.lastElementChild.querySelector('input').focus()
}
</script>
<template>
  <section>
    <header>
      <h2>Presentaciones ({{ rows.length }})</h2>
      <button class="btn btn-ghost" type="button" @click="add">+ Agregar presentación</button>
    </header>
    <p class="muted">El inventario físico incluye las unidades reservadas. Las disponibles se calculan automáticamente.</p>
    <datalist id="sizes">
      <option v-for="o in options" :key="o.id" :value="o.value" />
    </datalist>
    <div ref="list">
      <fieldset v-for="(row,i) in rows" :key="row.id || i">
        <legend>Presentación {{ i + 1 }}{{ row.id ? '' : ' · Nueva' }}</legend>
        <div class="fields">
          <label v-if="definition" class="field">Presentación
            <input v-model.trim="row.label" maxlength="80" placeholder="Ej. 750 ml" list="sizes" :required="!row.id || !!row.initial.label">
          </label>
          <label class="field">SKU
            <input v-model.trim="row.sku" maxlength="80" placeholder="Código interno" :required="!definition && !row.id">
          </label>
          <label class="field">Código de barras
            <input v-model.trim="row.barcode" maxlength="120" placeholder="Opcional">
          </label>
          <label class="field">Precio
            <input v-model.number="row.price" type="number" min="0" max="99999999.99" step="0.01" required>
          </label>
          <label class="field">Inventario físico
            <input v-model.number="row.onHand" type="number" :min="row.reserved" max="2147483647" step="1" required :disabled="disableStock">
          </label>
        </div>
        <footer>
          <label><input v-model="row.isActive" type="checkbox"> Activa</label>
          <span>{{ row.reserved }} reservadas · <b>{{ Math.max(0, row.onHand - row.reserved) }} disponibles</b></span>
          <button v-if="!row.id && rows.length > 1" class="btn btn-danger" type="button" @click="rows.splice(i,1)">Quitar</button>
        </footer>
      </fieldset>
    </div>
    <p v-if="duplicated" role="alert">{{ duplicated }} Usa códigos distintos para cada presentación.</p>
  </section>
</template>
<style scoped>
section{border-top:1px solid var(--outline);margin:24px 0;padding-top:20px}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h2{margin:0;font-size:20px}
fieldset{margin:14px 0;padding:14px;border-radius:12px;background:var(--bg-soft);border:1px solid var(--outline)}
legend{font-weight:800;font-size:14px;color:var(--accent)}
.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:12px}
footer{margin-top:12px;color:var(--muted);font-size:14px}
footer label{cursor:pointer;font-weight:700}
[role=alert]{color:var(--danger)}
</style>
