<script setup>
import { ref, watch } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'

const admin = useAdminStore()
const auth = useAuthStore()
const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const settings = ref(null)
const busy = ref(false)
const message = ref('')
let revision = 0

async function request(save = false) {
  const id = ++revision
  message.value = ''
  if (!save) settings.value = null
  if (!auth.canManageInventory || admin.selectedStore?.slug !== 'la-cantina') {
    message.value = 'Selecciona La Cantina con una cuenta de administración.'
    return
  }
  busy.value = true
  try {
    const data = await (save
      ? admin.authorizedRequest('/admin/pickup', { method: 'PATCH', body: settings.value })
      : admin.authorizedRequest('/storefront/pickup'))
    if (id !== revision) return
    settings.value = data
    if (save) message.value = 'Cambios guardados.'
  } catch (error) {
    if (id === revision) message.value = error.message
  } finally {
    if (id === revision) busy.value = false
  }
}
watch(() => admin.requestScopeKey, () => request(), { immediate: true })
</script>

<template>
  <PageHeader title="Recogida en tienda" description="Configura el punto de recogida y los horarios que verán los clientes al comprar." />
  <form v-if="settings" class="panel pickup" @submit.prevent="request(true)" @input="message = ''">
    <fieldset :disabled="busy">
      <label class="check"><input v-model="settings.enabled" type="checkbox"> Ofrecer recogida gratuita</label>
      <label class="field">Dirección del establecimiento
        <input v-model.trim="settings.address" required maxlength="200" />
      </label>
      <h2>Horario semanal</h2>
      <p class="muted">Hora de Colombia. Marca los días de apertura. Si el cierre es anterior a la apertura, la jornada termina al día siguiente.</p>
      <div v-for="(day, i) in settings.hours" :key="i" class="day">
        <label class="check"><input v-model="day.closed" type="checkbox" :true-value="false" :false-value="true" /> {{ days[i] }}</label>
        <span v-if="day.closed" class="muted">Cerrado</span>
        <template v-else>
          <label>Apertura<input v-model="day.open" type="time" required :aria-label="'Apertura del ' + days[i]" /></label>
          <label>Cierre<input v-model="day.close" type="time" required :aria-label="'Cierre del ' + days[i]" /></label>
          <small v-if="day.close < day.open">Día siguiente</small>
        </template>
      </div>
      <button class="btn btn-primary">{{ busy ? 'Guardando…' : 'Guardar cambios' }}</button>
    </fieldset>
  </form>
  <p v-if="message || !settings" role="status" class="status-message">{{ message || 'Cargando…' }}</p>
</template>

<style scoped>
.pickup { max-width: 800px }
fieldset { padding:0; border:0; min-width:0 }
.check { display:flex; align-items:center; gap:9px; font-weight:600 }
.check input { width:18px; height:18px; accent-color:#194888 }
.field, h2, button { margin-top:20px }
.day { display:grid; grid-template-columns: 1.2fr 1fr 1fr 1fr; align-items:center; gap:10px; padding:12px 0; border-bottom:1px solid #dde5ef }
.day label:not(.check) { display:grid; gap:4px; font-size:12px }
input[type=time] { min-width:0; padding:8px; border-radius:7px; border:1px solid #bbc9db; font:inherit }
small { color:#194888 }
@media(max-width:680px) {
  .day { grid-template-columns:1fr 1fr }
  .day .check { grid-column:1/-1 }
  small { grid-column:2 }
}
</style>
