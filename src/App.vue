<template>
  <div class="app-shell">
    <!-- Mobile Header -->
    <header class="mobile-header">
      <div class="mobile-header-brand">
        <div class="brand-icon">🛺</div>
        <div class="brand-name">TukTrack</div>
      </div>
      <button class="hamburger" :class="{ active: mobileMenuOpen }" @click="mobileMenuOpen = !mobileMenuOpen">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>

    <!-- Mobile Menu Overlay -->
    <div v-if="mobileMenuOpen" class="mobile-menu-overlay" @click="mobileMenuOpen = false"></div>

    <!-- Sidebar -->
    <aside class="sidebar" :class="{ 'mobile-open': mobileMenuOpen }">
      <div class="sidebar-brand">
        <div class="brand-icon">🛺</div>
        <div class="brand-name">TukTrack</div>
        <div class="brand-sub">Fleet Manager</div>
      </div>

      <nav class="sidebar-nav">
        <router-link 
          to="/" 
          class="nav-link" 
          active-class="active" 
          exact
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">📊</span> Dashboard
        </router-link>
        <router-link 
          to="/rickshaws" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">🛺</span> Rickshaws
        </router-link>
        <router-link 
          to="/remittance" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">💸</span> Remittances
        </router-link>
        <router-link 
          to="/expenses" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">🔧</span> Expenses
        </router-link>
        <router-link 
          to="/reports" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">📈</span> Reports
        </router-link>
        <router-link 
          to="/operators" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">👤</span> Operators
        </router-link>
        <router-link 
          to="/manage" 
          class="nav-link" 
          active-class="active"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">⚙️</span> Manage
        </router-link>
      </nav>

      <div class="sidebar-footer">
        Rickshaw Management v1.0<br>
        © {{ new Date().getFullYear() }}
      </div>
    </aside>

    <!-- Main -->
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMainStore } from '@/stores/main'

const store = useMainStore()
const mobileMenuOpen = ref(false)

onMounted(async () => {
  await store.loadAll()
})
</script>
