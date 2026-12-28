<script setup>
import { computed, ref, watch } from 'vue'
import { storefrontEnvironment, buildStorefrontHeaders } from '../../lib/storefrontApi'

const props = defineProps({ banner: { type: Object, required: true } })
const failed = ref(false)
const internal = computed(() => props.banner.ctaUrl?.startsWith('/'))
const component = computed(() => !props.banner.ctaUrl ? 'article' : internal.value ? 'RouterLink' : 'a')
watch(() => [props.banner.id, props.banner.imageUrl, props.banner.mobileImageUrl], () => { failed.value = false })

function trackClick() {
  if (!props.banner.ctaUrl) return
  const url = storefrontEnvironment.apiUrl + '/storefront/banners/' + props.banner.id + '/click'
  void fetch(url, { method: 'POST', headers: buildStorefrontHeaders(), keepalive: true }).catch(() => {})
}
</script>

<template>
  <component :is="component" class="promotion" :class="[banner.placement, { failed, artwork: banner.imageOnly && !failed }]"
    :to="internal ? banner.ctaUrl : undefined" :href="!internal && banner.ctaUrl || undefined"
    @click="trackClick">
    <picture v-if="!failed">
      <source v-if="banner.mobileImageUrl" media="(max-width: 720px)" :srcset="banner.mobileImageUrl">
      <img :loading="banner.placement === 'main' ? 'eager' : 'lazy'" decoding="async" :src="banner.imageUrl" :alt="banner.altText || (banner.imageOnly ? banner.title : '')" @error="failed = true">
    </picture>
    <div v-if="!banner.imageOnly || failed" class="copy">
      <h2>{{ banner.title }}</h2>
      <p v-if="banner.subtitle">{{ banner.subtitle }}</p>
      <span v-if="banner.ctaLabel && banner.ctaUrl">{{ banner.ctaLabel }} <b aria-hidden="true">→</b></span>
    </div>
  </component>
</template>

<style scoped>
.promotion {
  display:grid;
  grid-template-columns:minmax(0,54%) minmax(0,46%);
  grid-template-areas:'copy image';
  background:var(--wine);
  color:white;
  border-radius:12px;
  overflow:hidden;
}
picture { grid-area:image; position:relative; min-height:clamp(285px,28vw,390px) }
img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 53% }
.main picture { clip-path:polygon(9% 0,100% 0,100% 100%,0 100%) }
.copy { grid-area:copy; align-self:center; padding:clamp(26px,3.5vw,50px) 7% clamp(26px,3.5vw,50px) 10%; overflow-wrap:anywhere }
h2 { margin:0; font:900 clamp(37px,5vw,70px)/1.04 var(--font-display); letter-spacing:-.055em; text-wrap:balance }
p { margin:16px 0 0; font-size:clamp(16px,1.55vw,21px); line-height:1.4 }
span { display:inline-flex; align-items:center; gap:20px; margin-top:22px; padding:12px 20px; border-radius:8px; background:var(--text-accent); color:var(--ink); font-size:16px; font-weight:800 }
a:hover span { background:var(--accent-hover) }
.secondary,.info { grid-template-columns:64% 36%; color:var(--ink); background:var(--wine-wash) }
.secondary:nth-child(even) { background:#fff3cb }
.secondary picture,.info picture { min-height:214px; mix-blend-mode:multiply }
.secondary img,.info img { object-fit:contain; padding:14px }
.secondary .copy,.info .copy { display:flex; flex-direction:column; align-items:start; padding:26px 0 26px 10% }
.secondary h2,.info h2 { font-size:clamp(22px,2.6vw,38px) }
.secondary p,.info p { order:-1; text-transform:uppercase; font-size:11px; font-weight:800; letter-spacing:.13em; margin:0 0 8px }
.secondary span,.info span { background:transparent; padding:0; gap:8px; font-size:14px }
a:is(.secondary,.info):hover span { text-decoration:underline }
@media(max-width:720px) {
  .main { grid-template-columns:1fr; grid-template-areas:'image' 'copy' }
  .main picture { min-height:clamp(200px,65vw,330px); clip-path:none }
  .main .copy { padding:20px }
  h2 { font-size:clamp(32px,9vw,44px) }
  p { margin-top:10px; font-size:15px }
  span { margin-top:16px; font-size:15px }
  .secondary picture,.info picture { min-height:165px }
}
.failed { display:block }
.artwork { display:block; border-radius:0; background:transparent }
.promotion.artwork picture,.promotion.artwork img { display:block; position:static; min-height:0; height:auto; clip-path:none; mix-blend-mode:normal; padding:0 }
</style>
