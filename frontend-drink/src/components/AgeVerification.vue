<template>
    <div v-if="!ageConfirmed" class="age-gate">
        <div class="inner">
            <img class="mark" src="/cantina.svg?v=2" alt="">
            <h2>La Cantina</h2>
            <p>Confirma que tienes 18 años o más para entrar. Está prohibida la venta de bebidas alcohólicas a menores de edad (Ley 124 de 1994).</p>
            <div class="buttons">
                <button class="b-yes" @click="confirmAge">Tengo 18 años o más</button>
                <a href="https://www.google.com" class="b-no">Salir</a>
            </div>
        </div>
    </div>
</template>
<script setup>
import { ref,onMounted } from 'vue'
const AGE_STORAGE_KEY = 'frontend-drink-age-confirmed'
const ageConfirmed = ref(false)

onMounted(() => {
    ageConfirmed.value = window.localStorage.getItem(AGE_STORAGE_KEY) === 'true'
})

function confirmAge() {
  ageConfirmed.value = true

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(AGE_STORAGE_KEY, 'true')
  }
}
</script>
<style scoped>
.age-gate {
  position: fixed;
  inset: 0;
  background: var(--ink);
  color: var(--text-on-dark);
  z-index: 300;
  display: grid;
  place-items: center;
  opacity: 1;
  transition: .4s opacity;
}

.age-gate.off {
  opacity: 0;
  pointer-events: none
}

.age-gate .inner {
  max-width: 420px;
  text-align: center;
  padding: 48px 32px
}

.age-gate .mark { width:84px; margin:0 auto 18px }

.age-gate h2 {
  font-family: var(--font-display);
  font-size: 38px;
  margin: 0 0 14px;
  font-weight: 700;
  letter-spacing: -.015em
}

.age-gate p {
  color: #dceaff;
  font-size: 14px;
  line-height: 1.6;
  margin: 0 0 28px
}

.age-gate .buttons {
  display: flex;
  gap: 10px;
  justify-content: center
}

.age-gate .b-yes {
  background: var(--text-accent);
  color: var(--text-primary);
  padding: 14px 12px;
  border-radius: 8px;
  font-size: 12px;
  letter-spacing: .04em;
  text-transform: uppercase;
  font-weight: 700
}

.age-gate .b-no {
  border: 1px solid rgba(250, 247, 242, .3);
  padding: 14px 26px;
  border-radius: 8px;
  font-size: 12px;
  letter-spacing: .04em;
  text-transform: uppercase;
  color: #dceaff
}

.age-gate .b-yes:hover {
  background: var(--accent-hover);
  color: var(--ink)
}
</style>
