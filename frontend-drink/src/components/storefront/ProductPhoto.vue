<script setup>
import { computed, ref, watch } from 'vue'
import { storefrontImage } from '../../lib/storefrontApi'
const props = defineProps({
  product: { type: Object, required: true },
  thumbnail: Boolean,
})
const failed = ref(false)
watch(() => props.product.imageUrl, () => { failed.value = false })
const positions = {
  ron: '0% 0%', whisky: '50% 0%', vodka: '100% 0%',
  tequila: '0% 100%', vino: '50% 100%', cerveza: '100% 100%',
}
const kind = computed(() => props.product.title.toLowerCase().split(' ')[0])
</script>

<template>
  <div class="photo" :class="{ thumbnail }">
    <img v-if="product.imageUrl && !failed" :src="storefrontImage(product.imageUrl)" :alt="product.title" :loading="thumbnail ? 'eager' : 'lazy'" @error="failed = true">
    <template v-else>
      <div v-if="Object.hasOwn(positions,kind)" class="example" :style="{backgroundPosition:positions[kind]}"></div>
      <img v-else-if="kind === 'aguardiente'" src="/aguardiente.webp" alt="" class="example">
      <svg v-else-if="['agua','soda'].includes(kind)" viewBox="0 0 80 200" aria-hidden="true">
        <path d="M30 10h20v40q0 7 13 26v105q0 9-9 9H26q-9 0-9-9V76q13-19 13-26Z" fill="#c5e0de" stroke="#769899" stroke-width="2"/>
        <path d="M28 6h24v14H28zM17 94h46v62H17z" fill="#2e6468"/>
        <path d="M24 80v100" stroke="#fff" opacity=".55" stroke-width="4"/>
        <text x="40" y="130" font-size="12" text-anchor="middle" fill="white">{{ product.brand }}</text>
      </svg>
      <strong v-else>{{ product.initials || product.title.slice(0, 2).toUpperCase() }}</strong>
      <small v-if="!thumbnail">Imagen de referencia</small>
    </template>
  </div>
</template>

<style scoped>
.photo{position:relative;display:grid;place-items:center;width:100%;height:100%;background:white;border-radius:8px;overflow:hidden}
.photo img,.example,.photo svg{position:absolute;width:86%;height:75%;object-fit:contain;top:12%}
.example{width:auto;max-width:100%;aspect-ratio:1;mix-blend-mode:multiply}
div.example{background-image:url('/categorias/referencias.webp');background-size:300% 200%;background-repeat:no-repeat}
small{position:absolute;bottom:3%;color:var(--text-secondary);font:500 10px var(--font-sans)}
strong{font:800 48px var(--font-display);color:var(--wine-2)}
.thumbnail{border-radius:inherit;background:transparent}
.thumbnail img,.thumbnail svg{width:94%;height:94%;top:3%;object-fit:contain}
.thumbnail div.example{width:100%;height:auto;aspect-ratio:1;top:50%;transform:translateY(-50%)}
.thumbnail strong{font-size:18px}
</style>
