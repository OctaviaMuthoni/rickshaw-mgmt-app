<template>
  <div class="login-page">
    <div class="login-card">
      <div class="login-header">
        <div class="logo">🛺</div>
        <h1>Fleet Manager</h1>
        <p>Sign in to your account</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label>Email Address</label>
          <input 
            v-model="email" 
            type="email" 
            required 
            placeholder="name@company.com"
            :class="{ 'error': errors.email }"
          />
        </div>

        <div class="form-group">
          <label>Password</label>
          <input 
            v-model="password" 
            type="password" 
            required 
            placeholder="••••••••"
          />
        </div>

        <button type="submit" class="btn-login" :disabled="loading">
          {{ loading ? 'Verifying...' : 'Sign In' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificationStore } from '../stores/notifications' // Changed from '@/stores/notifications'

const notify = useNotificationStore()

const email = ref('')
const password = ref('')
const loading = ref(false)
const router = useRouter()
const errors = reactive({ email: false })

function validateEmail(email) {
  return String(email)
    .toLowerCase()
    .match(/^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/);
}

async function handleLogin() {
  // Basic Validation
  errors.email = !validateEmail(email.value)
  if (errors.email || !password.value) {
    notify.error('Please enter a valid email and password')
    return
  }

  loading.value = true
  try {
    const data = await apiJson('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.value, password: password.value })
    })

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    notify.success(`Welcome back, ${data.user.name}`)
    router.push('/')
  } catch (error) {
    notify.error(error.message || 'Login failed')
  } finally {
    loading.value = false
  }
}
</script>