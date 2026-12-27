<script setup>
import { computed, ref, watch } from 'vue'
import { storefrontEnvironment, buildStorefrontHeaders } from '../../lib/storefrontApi'

const props = defineProps({ banner: { type: Object, required: true } })
const failed = ref(false)
const optimizedMobile = computed(() => {
  const image = props.banner.mobileImageUrl
  if (['/banners/blancos-celular.jpg', '/banners/vinos-celular.jpg'].includes(image)) {
    return image.replace('.jpg', '.webp')
  }
  return ''
})
const internal = computed(() => props.banner.ctaUrl?.startsWith('/'))
const component = computed(() => !props.banner.ctaUrl ? 'article' : internal.value ? 'RouterLink' : 'a')
watch(() => props.banner.id, () => { failed.value = false })

function trackClick() {
  if (!props.banner.ctaUrl) return
  const url = storefrontEnvironment.apiUrl + '/storefront/banners/' + props.banner.id + '/click'
  void fetch(url, { method: 'POST', headers: buildStorefrontHeaders(), keepalive: true }).catch(() => {})
}
</script>

<template>
  <component :is="component" class="promotion" :class="[banner.placement, { artwork: banner.imageOnly && !failed }]"
    :to="internal ? banner.ctaUrl : undefined" :href="!internal && banner.ctaUrl || undefined"
    @click="trackClick">
    <picture v-if="!failed">
      <source v-if="optimizedMobile" media="(max-width: 720px)" type="image/webp" :srcset="optimizedMobile">
      <source v-if="banner.mobileImageUrl" media="(max-width: 720px)" :srcset="banner.mobileImageUrl">
      <img :loading="banner.placement === 'main' ? 'eager' : 'lazy'" decoding="async" :src="banner.imageUrl" :alt="banner.altText || (banner.imageOnly ? banner.title : '')" @error="failed = true">
    </picture>
    <div v-if="!banner.imageOnly || failed" class="copy">
      <h2>{{ banner.title }}</h2>
      <p v-if="banner.subtitle">{{ banner.subtitle }}</p>
      <span v-if="banner.ctaLabel">{{ banner.ctaLabel }} <b aria-hidden="true">→</b></span>
    </div>
  </component>
</template>

<style scoped>
.promotion { position: relative; isolation: isolate; display: grid; align-items: center; background: #40101c; color: #fff; border-radius: 22px; overflow: hidden; text-decoration: none; min-height: clamp(320px, 33vw, 435px); }
picture, img, .promotion::after { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.promotion::after { content: ''; z-index: -1; background: linear-gradient(90deg, #180d0ce6, #180d0c80 52%, transparent); }
.copy { padding: 6% 6% max(72px, 6%); width: 69%; overflow-wrap: anywhere; }
h2 { margin: 0; font: 700 clamp(34px, 4.5vw, 64px)/1.05 var(--font-display); color: inherit; letter-spacing: -.035em; }
p { margin: 14px 0 0; font-size: clamp(15px, 1.3vw, 19px); line-height: 1.5; }
span { display: inline-flex; gap: 14px; align-items: center; background: #fff9ee; color: #31121a; border-radius: 40px; padding: 13px 22px; margin-top: 22px; font-size: 14px; font-weight: 700; }
a:hover span { background: #f5daaa; }
.secondary, .info { min-height: 245px; }
.secondary .copy, .info .copy { padding-block: 38px; width: 82%; }
.secondary h2, .info h2 { font-size: clamp(30px, 3vw, 42px); }
@media (max-width:720px) {
  .promotion { min-height: min(118vw, 510px); align-items: end; }
  .promotion::after { background: linear-gradient(transparent, #180d0caa 48%, #180d0cf5); }
  .promotion .copy { width: 100%; padding: 70px 22px 76px; }
  .secondary .copy, .info .copy { padding-bottom: 28px; }
}
.promotion.artwork { display: block; min-height: 0; border-radius: 0; background: transparent; }
.artwork::after { content: none; }
.artwork picture, .artwork img { display: block; position: static; height: auto; object-fit: contain; }
</style>
