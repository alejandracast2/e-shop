<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { toErrorMessage } from '@/lib/api'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({
  email: '',
  password: '',
})

const reveal = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

const loginNotice = computed(() => {
  if (route.query.reason === 'admin_role') {
    return 'Tu usuario no tiene un rol valido para este panel.'
  }

  return ''
})

const redirectTarget = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : '/',
)

const submit = async () => {
  submitting.value = true
  errorMessage.value = ''

  try {
    await auth.login(form)
    await router.replace(redirectTarget.value)
  } catch (error) {
    errorMessage.value = toErrorMessage(error, 'Credenciales invalidas.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="login-view">
    <article class="panel login-card fade-in">
      <div class="brand">
        <img src="/cantina.svg" width="52" alt="">
        <div>
          <h1 class="title">Iniciar sesión</h1>
          <p class="muted">Administración de la tienda</p>
        </div>
      </div>

      <div v-if="loginNotice" class="status-message status-message--error">{{ loginNotice }}</div>

      <form class="login-form" @submit.prevent="submit">
        <label class="field">
          <span>Correo electrónico</span>
          <input v-model.trim="form.email" type="email" autocomplete="username" required />
        </label>

        <label class="field">
          <span>Contraseña</span>
          <input
            v-model="form.password"
            :type="reveal ? 'text' : 'password'"
            autocomplete="current-password"
            required
          />
        </label>

        <label class="checkbox-row"><input type="checkbox" v-model="reveal"> Mostrar contraseña</label>
        <button class="btn btn-primary" type="submit" :disabled="submitting">
          {{ submitting ? 'Entrando...' : 'Entrar' }}
        </button>
      </form>

      <div v-if="errorMessage" class="status-message status-message--error">{{ errorMessage }}</div>

    </article>
  </section>
</template>

<style scoped>
.login-view {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
}

.login-card {
  padding:clamp(20px,4vw,38px);
  width: min(460px, 100%);
  display: grid;
  gap: 18px;
}

.login-form {
  display: grid;
  gap: 12px;
}

</style>
