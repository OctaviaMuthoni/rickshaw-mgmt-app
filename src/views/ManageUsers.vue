<template>
  <div class="tab-content">
    <div class="flex-between" style="margin-bottom: 20px;">
      <h3 class="section-title">System Access Control</h3>
      <button class="btn btn-primary btn-sm" @click="showAddUser = true">➕ Add User</button>
    </div>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Loading system users...</p>
    </div>

    <div v-else>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Last Login</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody v-if="users.length > 0">
            <tr v-for="user in users" :key="user.id">
              <td>
                <div class="user-cell">
                  <img :src="user.avatar_url || `https://ui-avatars.com/api/?name=${user.name}&background=random`" class="user-avatar" />
                  <div class="user-info">
                    <div class="user-name">{{ user.name }}</div>
                    <div class="user-email">{{ user.email }}</div>
                  </div>
                </div>
              </td>
              <td><span class="badge" :class="user.role === 'admin' ? 'badge-purple' : 'badge-blue'">{{ user.role }}</span></td>
              <td class="mono">{{ user.lastLogin || 'Never' }}</td>
              <td><span class="status-dot" :class="user.active ? 'active' : 'inactive'"></span> {{ user.active ? 'Active' : 'Disabled' }}</td>
              <td>
                <button class="btn-secondary btn-sm">Edit</button>
              </td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr>
              <td colspan="5" class="text-center">No users found in the system.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    </div>

    <!-- Add User Modal -->
    <div v-if="showAddUser" class="modal-overlay">
      <div class="modal-card">
        <div class="modal-header">
          <h2>Add New System User</h2>
          <button class="btn-close" @click="showAddUser = false">×</button>
        </div>
        <form @submit.prevent="saveUser" class="modal-body">
          <div class="form-group">
            <label>Full Name</label>
            <input v-model="newUser.name" required placeholder="Enter name" />
          </div>
          <div class="form-group">
            <label>Email Address</label>
            <input v-model="newUser.email" type="email" required placeholder="email@company.com" />
          </div>
          <div class="form-group">
            <label>Initial Password</label>
            <input v-model="newUser.password" type="password" required placeholder="••••••••" />
          </div>
          <div class="form-group">
            <label>Role</label>
            <select v-model="newUser.role">
              <option value="manager">Manager</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="showAddUser = false">Cancel</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? 'Saving...' : 'Create User' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import { apiJson } from '@/utils/api'
import { useNotificationStore } from '@/stores/notifications'

const notify = useNotificationStore()
const users = ref([])
const loading = ref(true)
const saving = ref(false)
const showAddUser = ref(false)

const newUser = reactive({
  name: '',
  email: '',
  password: '',
  role: 'manager'
})

async function fetchUsers() {
  loading.value = true
  try {
    users.value = await apiJson('/api/users')
  } catch (err) {
    notify.error(err.message)
  } finally {
    loading.value = false
  }
}

async function saveUser() {
  saving.value = true
  try {
    const data = await apiJson('/api/users', {
      method: 'POST',
      body: JSON.stringify(newUser)
    })

    notify.success('User created successfully')
    showAddUser.value = false
    newUser.name = ''
    newUser.email = ''
    newUser.password = ''
    fetchUsers()
  } catch (err) {
    notify.error(err.message)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  fetchUsers()
})
</script>
