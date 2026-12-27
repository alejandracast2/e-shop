<script setup>
import { computed, ref } from 'vue'
import { useStorefrontAuthStore } from '../../stores/storefrontAuth'
import { useStorefrontUiStore } from '../../stores/storefrontUi'
import { changeAddress, deliveryFields } from '../../lib/addresses'
import DeliveryFields from './DeliveryFields.vue'

const auth = useStorefrontAuthStore()
const ui = useStorefrontUiStore()
const addresses = computed(() => [...(auth.customerProfile?.addresses || [])]
  .sort((a, b) => Number(b.isDefault) - Number(a.isDefault)))
const draft = ref(null)
const editingId = ref('')
const busy = ref(false)
const error = ref('')

function edit(row) {
  error.value = ''
  editingId.value = row?.id || ''
  draft.value = {
    ...deliveryFields(row, auth.customerProfile),
    label: row?.label || '',
    isDefault: row?.isDefault || !addresses.value.length,
  }
}

async function update(method, path, message, body) {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    await changeAddress(auth.customerProfile, method, path, body)
    draft.value = null
    ui.showToast(message)
  } catch (err) {
    error.value = err.message
  } finally {
    busy.value = false
  }
}

function remove(row) {
  if (window.confirm('¿Eliminar la dirección «' + (row.label || row.address1) + '»?')) {
    update('DELETE', '/' + row.id, 'Dirección eliminada.')
  }
}

function save() {
  const id = editingId.value
  update(id ? 'PATCH' : 'POST', id ? '/' + id : '', 'Dirección guardada.', draft.value)
}
</script>

<template>
  <section class="book" aria-labelledby="profile-title" :aria-busy="busy">
    <div v-if="!auth.customerProfile" class="card">
      <p>No pudimos cargar tus direcciones.</p>
      <button @click="auth.loadCustomerProfile()">Reintentar</button>
    </div>
    <form v-else-if="draft" class="card" @submit.prevent="save">
      <h2>{{ editingId ? 'Editar dirección' : 'Nueva dirección' }}</h2>
      <label>Nombre de la dirección
        <input v-model.trim="draft.label" required maxlength="80" placeholder="Casa, trabajo u otro" />
      </label>
      <DeliveryFields v-model="draft" />
      <label v-if="addresses.length && !addresses.some(a => a.id === editingId && a.isDefault)">
        <input v-model="draft.isDefault" type="checkbox" /> Usar como predeterminada
      </label>
      <div class="actions">
        <button class="main" :disabled="busy">Guardar dirección</button>
        <button type="button" :disabled="busy" @click="draft = null; error = ''">Cancelar</button>
      </div>
    </form>
    <template v-else>
      <header class="card">
        <h2>Direcciones guardadas ({{ addresses.length }})</h2>
        <button class="main" :disabled="busy" @click="edit()">+ Agregar dirección</button>
      </header>
      <p v-if="!addresses.length" class="card">Guarda tu primera dirección para completar más rápido tus compras.</p>
      <article v-for="row in addresses" :key="row.id" class="card" :class="{ primary: row.isDefault }">
        <h2>{{ row.label || 'Dirección de entrega' }} <small v-if="row.isDefault">Predeterminada</small></h2>
        <p>{{ [row.address1, row.address2, row.extraJson?.neighborhood].filter(Boolean).join(', ') }}</p>
        <p>{{ row.city }}, {{ row.state }} {{ row.zip }}</p>
        <p v-if="row.extraJson?.recipient">{{ row.extraJson.recipient }} · {{ row.extraJson.phone }}</p>
        <p v-if="row.extraJson?.instructions">{{ row.extraJson.instructions }}</p>
        <div class="actions">
          <button :disabled="busy" @click="edit(row)">Editar</button>
          <button v-if="!row.isDefault" :disabled="busy" @click="update('PATCH', '/' + row.id + '/default', 'Dirección predeterminada actualizada.')">Usar como predeterminada</button>
          <button :disabled="busy" @click="remove(row)">Eliminar</button>
        </div>
      </article>
    </template>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.book { min-width:0; font-size:14px; overflow-wrap:anywhere }
.card { background:white; padding:clamp(16px,3vw,26px); border:1px solid #e9dfda; border-radius:18px; margin-bottom:16px }
.primary { border-color:var(--wine) }
header,.actions,h2 { display:flex; align-items:center; flex-wrap:wrap; gap:12px }
header { justify-content:space-between }
h2 { font-size:18px; margin:0 }
article h2,form h2 { margin-bottom:16px }
small { color:var(--wine); background:#fff1ee; padding:5px 10px; border-radius:20px; font-size:12px }
p { margin:5px 0; line-height:1.5 }
.actions { margin-top:16px; border-top:1px solid #eee6e2; padding-top:12px }
button { font:inherit; color:var(--wine); cursor:pointer; font-weight:700; min-height:40px; background:none; border:none }
button:hover { text-decoration:underline }
.main { padding:10px 18px; background:var(--wine); color:white; border-radius:24px }
input:not([type=checkbox]) { display:block; width:100%; box-sizing:border-box; border:1px solid #ccc8c4; padding:12px; border-radius:12px; margin-top:7px; font:inherit }
input { accent-color:var(--wine) }
[role=alert] { color:var(--wine) }

@media(max-width:760px){
  .book,.card { min-width:0 }
  .card { padding:16px }
  .actions { gap:6px 12px }
  button { min-height:44px; padding-inline:2px }
  .main { width:100% }
}

</style>
