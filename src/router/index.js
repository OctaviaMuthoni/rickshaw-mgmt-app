import { createRouter, createWebHashHistory } from 'vue-router'
import Dashboard      from '../views/Dashboard.vue'
import Rickshaws      from '../views/Rickshaws.vue'
import RickshawDetail from '../views/RickshawDetail.vue'
import Remittance     from '../views/Remittance.vue'
import Expenses       from '../views/Expenses.vue'
import Reports        from '../views/Reports.vue'
import Manage         from '../views/Manage.vue'
import Operators      from '../views/Operators.vue'
import Login          from '../views/Login.vue'

const routes = [
  { path: '/',                name: 'dashboard',       component: Dashboard },
  { path: '/login',           name: 'login',           component: Login },
  { path: '/rickshaws',       name: 'rickshaws',       component: Rickshaws },
  { path: '/rickshaws/:id',   name: 'rickshaw-detail', component: RickshawDetail },
  { path: '/remittance',      name: 'remittance',      component: Remittance },
  { path: '/expenses',        name: 'expenses',        component: Expenses },
  { path: '/reports',         name: 'reports',         component: Reports },
  { path: '/manage',          name: 'manage',          component: Manage },
  { path: '/operators',       name: 'operators',       component: Operators },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

// 🔐 GLOBAL AUTHENTICATION GUARD
router.beforeEach((to, from, next) => {
  // Check if user is logged in. 
  // Replace this with your actual auth check logic (e.g., localStorage, Firebase Auth state, or Pinia store)
  const isAuthenticated = !!localStorage.getItem('user_token') 

  // If the user is trying to access any page other than login, and they are not authenticated
  if (to.name !== 'login' && !isAuthenticated) {
    // Redirect them straight to the login page
    next({ name: 'login' })
  } else if (to.name === 'login' && isAuthenticated) {
    // If they are already logged in and try to go back to the login page manually, push them to dashboard
    next({ name: 'dashboard' })
  } else {
    // Otherwise, let them proceed normally!
    next()
  }
})

export default router