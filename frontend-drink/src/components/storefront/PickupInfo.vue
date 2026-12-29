<script setup>
import { computed } from 'vue'
import { pickupAppointment, pickupSchedule, windowTime } from '../../lib/pickup'
const props = defineProps({ pickup: { type: Object, required: true } })
const schedule = computed(() => pickupSchedule(props.pickup.hours))
</script>

<template>
  <section class="pickup-info">
    <strong>Recogida en tienda · Gratis</strong>
    <span>{{ pickup.address }}</span>
    <time v-if="pickup.pickupAt" :datetime="pickup.pickupAt">
      <b>{{ pickupAppointment.format(new Date(pickup.pickupAt)) }}<template v-if="pickup.pickupUntil"> - {{ windowTime(pickup.pickupUntil) }}</template></b> (hora de Colombia)
    </time>
    <div v-for="row in (pickup.pickupAt ? [] : schedule)" :key="row.days">
      <b>{{ row.days }}</b><span>{{ row.time }}</span>
    </div>
    <small>Espera a que el pedido esté listo para recoger y presenta tu documento de identidad.</small>
  </section>
</template>

<style scoped>
.pickup-info { display:grid; gap:9px; padding:16px; border-radius:12px; border:1px solid var(--line); background:var(--bone-4); color:var(--text-primary); text-align:left; overflow-wrap:anywhere; font-size:14px; line-height:1.45 }
.pickup-info strong { color:var(--wine); font:700 14px/1.4 var(--font-display) }
.pickup-info time { color:var(--ink); font-variant-numeric:tabular-nums }
.pickup-info div { display:flex; flex-wrap:wrap; gap:3px 12px; justify-content:space-between; border-top:1px solid var(--line); padding-top:7px }
.pickup-info small { font-size:13px; color:var(--text-secondary) }
</style>
