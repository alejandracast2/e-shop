<script setup>
import { computed, ref } from 'vue'
import { pickupCard, pickupDay, windowTime } from '../../lib/pickup'

const date = defineModel('date', { type: String, required: true })
const selected = defineModel('selected', { type: String, required: true })
defineProps({ slots: { type: Array, required: true }, loading: Boolean })
const today = pickupDay()
const offset = (Date.parse(date.value) - Date.parse(today)) / 86400000
const first = ref(pickupCard(date.value, -(offset % 2)).date)
const cards = computed(() => [pickupCard(first.value), pickupCard(first.value, 1)])
const active = computed(() => pickupCard(date.value))

function move(offset) {
  first.value = pickupCard(first.value, offset).date
  date.value = first.value
}
</script>

<template>
  <section class="picker">
    <div class="heading">
      <h3>Elige el día de recogida</h3>
      <div class="arrows">
        <button type="button" aria-label="Días anteriores" :disabled="first <= today" @click="move(-2)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>
        <button type="button" aria-label="Días siguientes" @click="move(2)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
      </div>
    </div>
    <div class="days" role="group" aria-label="Día de recogida">
      <button v-for="day in cards" :key="day.date" type="button" :aria-label="day.label"
        :aria-pressed="date === day.date" @click="date = day.date">
        <span>{{ day.short }}</span>
        <strong>{{ day.number }}</strong>
        <svg v-if="date === day.date" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12 4 4 8-8"/></svg>
      </button>
    </div>
    <h3 aria-live="polite">Horarios para {{ active.label }}</h3>
    <p v-if="loading" role="status">Consultando horarios…</p>
    <div v-else-if="slots.length" class="times" role="group" aria-label="Horario de recogida">
      <button v-for="slot in slots" :key="slot.start" type="button"
        :aria-pressed="selected === slot.start" @click="selected = slot.start">
        <span>{{ windowTime(slot.start) }}</span> – <span>{{ windowTime(slot.end) }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.picker {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  min-width: 0;
  color: var(--ink);
  font-family: var(--font-sans);
}
.heading, .arrows { display:flex; align-items:center; justify-content:space-between; gap:8px }
h3 { margin:0; font:700 16px/1.35 var(--font-display); letter-spacing:-.015em }
p { margin:0; color:var(--text-secondary); font-size:14px }
button {
  color: var(--text-brand);
  font: 700 14px/1.4 var(--font-sans);
  background: var(--bone);
  border: 1px solid var(--line);
  border-radius: 12px;
  transition: background-color .15s, border-color .15s, color .15s;
}
svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round }
.arrows button { display:grid; place-items:center; width:38px; height:38px; padding:0; border-radius:50% }
.arrows button:disabled { color:var(--ink-4); opacity:.45; cursor:default }
.days, .times { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px }
.days { margin-bottom:6px }
.days button { display:grid; place-items:center; position:relative; padding:10px 8px; gap:2px }
.days span { font-size:12px; letter-spacing:.08em; text-transform:uppercase }
.days strong { font:800 24px/1.15 var(--font-display) }
.days svg { position:absolute; top:9px; right:9px; background:var(--text-accent); color:var(--ink); border-radius:50% }
.times button { min-height:46px; padding:10px 4px; font-size:clamp(13px,3.35cqi,15px); font-variant-numeric:tabular-nums }
.times span { white-space:nowrap }
@media (hover:hover) {
  button:not(:disabled):hover { background:var(--wine-wash); border-color:var(--wine) }
}
.days button[aria-pressed=true], .times button[aria-pressed=true] {
  background:var(--wine);
  border-color:var(--wine);
  color:var(--text-on-dark);
}
button:focus-visible { outline:3px solid var(--text-brand-dark); outline-offset:3px }
@container (max-width:420px) {
  h3 { font-size:14px }
  .days,.times { gap:8px }
  .times button { font-size:12px; padding:9px 2px }
}
@container (max-width:340px) {
  .times { grid-template-columns:1fr }
  .times button { font-size:14px }
}
</style>
