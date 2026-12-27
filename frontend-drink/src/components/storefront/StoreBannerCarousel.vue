<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import BannerCard from './BannerCard.vue'

import { useStorefrontBannersStore } from '../../stores/storefrontBanners'

const bannersStore = useStorefrontBannersStore()
const banners = computed(() => bannersStore.banners.filter(b => b.placement === 'main'))

const activeIndex = ref(0)
const autoplayTimer = ref(null)
const isPaused = ref(false)

const activeBanner = computed(() => banners.value[activeIndex.value] ?? null)
const hasMultipleBanners = computed(() => banners.value.length > 1)
watch(
  banners,
  (items) => {
    if (!items.length) {
      activeIndex.value = 0
      stopAutoplay()
      return
    }

    if (activeIndex.value >= items.length) activeIndex.value = 0
    startAutoplay()
  },
)

onMounted(() => {
  startAutoplay()
})

onUnmounted(() => {
  stopAutoplay()
})

function startAutoplay() {
  stopAutoplay()

  if (!hasMultipleBanners.value || isPaused.value || prefersReducedMotion()) return
  autoplayTimer.value = window.setTimeout(nextBanner, activeBanner.value.durationSeconds * 1000)
}

function stopAutoplay() {
  if (autoplayTimer.value !== null) {
    window.clearTimeout(autoplayTimer.value)
    autoplayTimer.value = null
  }
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function setActiveBanner(index) {
  if (!banners.value.length) return
  activeIndex.value = (index + banners.value.length) % banners.value.length
  startAutoplay()
}

function nextBanner() {
  setActiveBanner(activeIndex.value + 1)
}

function previousBanner() {
  setActiveBanner(activeIndex.value - 1)
}

function pauseAutoplay() {
  isPaused.value = true
  stopAutoplay()
}

function resumeAutoplay() {
  isPaused.value = false
  startAutoplay()
}

let touchStart
function beginSwipe(event) {
  touchStart = event.touches.length === 1 ? event.touches[0] : null
  stopAutoplay()
}

function endSwipe(event) {
  if (touchStart && hasMultipleBanners.value) {
    const dx = event.changedTouches[0].clientX - touchStart.clientX
    const dy = event.changedTouches[0].clientY - touchStart.clientY
    if (event.changedTouches.length === 1 && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (event.cancelable) event.preventDefault()
      setActiveBanner(activeIndex.value + (dx < 0 ? 1 : -1))
    }
  }
  touchStart = null
  resumeAutoplay()
}
</script>

<template>
  <section
    v-if="activeBanner"
    class="store-banner-carousel"
    aria-roledescription="carrusel"
    aria-label="Promociones destacadas"
    @touchstart.passive="beginSwipe" @touchend="endSwipe" @touchcancel="resumeAutoplay"
    @pointerenter="$event.pointerType === 'mouse' && pauseAutoplay()"
    @mouseleave="resumeAutoplay"
    @focusin="pauseAutoplay"
    @focusout="resumeAutoplay"
  >
    <div class="banner-shell" :class="{ artwork: activeBanner.imageOnly }">
      <Transition name="banner-fade" mode="out-in">
        <BannerCard :key="activeBanner.id" :banner="activeBanner" />
      </Transition>
      <div v-if="hasMultipleBanners" class="banner-controls">
        <div class="banner-dots" role="tablist" aria-label="Seleccionar promoción">
          <button
            v-for="(banner, index) in banners"
            :key="banner.id"
            class="banner-dot"
            :class="{ 'banner-dot--active': index === activeIndex }"
            type="button"
            role="tab"
            :aria-selected="index === activeIndex"
            :aria-label="`Mostrar promoción ${index + 1}: ${banner.title}`"
            @click="setActiveBanner(index)"
          ></button>
        </div>

        <div class="banner-arrows">
          <button class="banner-arrow" type="button" aria-label="Promoción anterior" @click="previousBanner">
            <span aria-hidden="true">←</span>
          </button>
          <button class="banner-arrow" type="button" aria-label="Siguiente promoción" @click="nextBanner">
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.store-banner-carousel {
  padding: 30px 8px 0;
}

.banner-shell {
  position: relative;
  max-width: 1280px;

  margin: 0 auto;
}

.banner-controls {
  position: absolute;
  z-index: 2;
  right: 28px;
  bottom: 24px;
  left: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
}

.banner-dots,
.banner-arrows {
  display: flex;
  align-items: center;
  gap: 9px;
}

.banner-dots { min-width: 0; overflow-x: auto; }
.banner-dot {
  flex-shrink: 0;
  width: 22px;
  height: 4px;
  padding: 0;
  border-radius: 999px;
  background: rgba(246, 240, 230, 0.44);
  transition: width 0.2s ease, background 0.2s ease;
}

.banner-dot--active {
  width: 32px;
  background: var(--text-on-dark);
}

.banner-arrow {
  display: grid;
  width: 38px;
  height: 38px;
  place-items: center;
  border: 1px solid rgba(246, 240, 230, 0.42);
  border-radius: 50%;
  color: var(--text-on-dark);
  font-size: 18px;
  transition: background 0.2s ease, color 0.2s ease;
}

.banner-arrow:hover,
.banner-arrow:focus-visible {
  background: var(--text-on-dark);
  color: var(--wine-2);
}

.banner-fade-enter-active,
.banner-fade-leave-active {
  transition: opacity 0.32s ease, transform 0.32s ease;
}

.banner-fade-enter-from,
.banner-fade-leave-to {
  opacity: 0;
  transform: translateX(10px);
}

@media (max-width: 720px) {
  .store-banner-carousel {
    padding-top: 22px;
  }

  .banner-controls {
    right: 20px;
    bottom: 18px;
    left: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .banner-fade-enter-active,
  .banner-fade-leave-active,
  .banner-dot,
  .banner-arrow {
    transition: none;
  }
}
.artwork .banner-controls { position: static; margin-top: 8px; }
.artwork .banner-arrow { background: var(--wine); }
.artwork .banner-arrow:hover, .artwork .banner-arrow:focus-visible { color: white; }
.artwork .banner-dot { background: #cbb8b8; }
.artwork .banner-dot--active { background: var(--wine); }
@media(max-width:720px){
  .store-banner-carousel { padding:12px 4px 0; touch-action:pan-y pinch-zoom }
  .banner-shell { overflow:hidden; border-radius:16px }
  .banner-arrow { width:42px; height:42px }
  .banner-dot { position:relative }
  .banner-dot::after { content:''; position:absolute; inset:-16px -4px }
  .banner-dots { padding-block:16px }
}
</style>
